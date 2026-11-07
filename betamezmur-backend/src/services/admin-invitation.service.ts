import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';

import { pool } from '../config/database.js';
import { sendEmail } from './email.service.js';

const INVITATION_EXPIRY_HOURS = 24;
const SALT_ROUNDS = 12;

export class InvitationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'InvitationError';
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

function getInvitationUrl(token: string): string {
  const baseUrl = process.env.ADMIN_INVITATION_BASE_URL;

  if (!baseUrl) {
    throw new Error('ADMIN_INVITATION_BASE_URL is not configured.');
  }

  const url = new URL(baseUrl);
  url.searchParams.set('token', token);
  return url.toString();
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  );
}

export async function createAdminInvitation(input: {
  inviterId: string;
  inviterRole: string;
  email: string;
  role: 'LANGUAGE_ADMIN' | 'MINOR_ADMIN';
  languageId: string;
}): Promise<void> {
  const email = input.email.trim().toLowerCase();

  if (input.inviterRole === 'MINOR_ADMIN') {
    throw new InvitationError(
      'Minor Admins cannot invite administrators.',
      403,
    );
  }

  if (input.inviterRole === 'LANGUAGE_ADMIN' && input.role !== 'MINOR_ADMIN') {
    throw new InvitationError(
      'Language Admins can invite Minor Admins only.',
      403,
    );
  }

  if (!['SUPER_ADMIN', 'LANGUAGE_ADMIN'].includes(input.inviterRole)) {
    throw new InvitationError('You cannot invite administrators.', 403);
  }

  const client = await pool.connect();
  const token = randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  let invitationId: string | undefined;

  try {
    await client.query('BEGIN');

    const languageResult = await client.query(
      `SELECT id
       FROM languages
       WHERE id = $1
         AND is_active = TRUE`,
      [input.languageId],
    );

    if (languageResult.rowCount !== 1) {
      throw new InvitationError('Language not found or inactive.', 404);
    }

    if (input.inviterRole === 'LANGUAGE_ADMIN') {
      const assignment = await client.query(
        `SELECT EXISTS (
           SELECT 1
           FROM language_admins
           WHERE user_id = $1
             AND language_id = $2
         ) AS assigned`,
        [input.inviterId, input.languageId],
      );

      if (assignment.rows[0].assigned !== true) {
        throw new InvitationError(
          'You are not assigned to this language.',
          403,
        );
      }
    }

    const existingUser = await client.query(
      `SELECT id FROM users WHERE LOWER(email) = $1`,
      [email],
    );

    if (existingUser.rowCount) {
      throw new InvitationError(
        'An account with this email already exists.',
        409,
      );
    }

    const roleResult = await client.query(
      `SELECT id
       FROM roles
       WHERE name = $1`,
      [input.role],
    );

    if (roleResult.rowCount !== 1) {
      throw new Error(`The ${input.role} role is missing.`);
    }

    // Expired invitations still occupy the unresolved-email unique index.
    await client.query(
      `UPDATE admin_invitations
       SET revoked_at = NOW()
       WHERE LOWER(email) = $1
         AND accepted_at IS NULL
         AND revoked_at IS NULL
         AND expires_at <= NOW()`,
      [email],
    );

    const invitationResult = await client.query(
      `INSERT INTO admin_invitations (
         email,
         role_id,
         language_id,
         invited_by_user_id,
         token_hash,
         expires_at
       )
       VALUES (
         $1, $2, $3, $4, $5,
         NOW() + ($6 * INTERVAL '1 hour')
       )
       RETURNING id`,
      [
        email,
        roleResult.rows[0].id,
        input.languageId,
        input.inviterId,
        tokenHash,
        INVITATION_EXPIRY_HOURS,
      ],
    );

    invitationId = String(invitationResult.rows[0].id);

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');

    if (error instanceof InvitationError) {
      throw error;
    }

    if (isUniqueViolation(error)) {
      throw new InvitationError(
        'An unresolved invitation already exists for this email.',
        409,
      );
    }

    throw error;
  } finally {
    client.release();
  }

  if (!invitationId) {
    throw new Error('Invitation could not be created.');
  }

  try {
    const invitationUrl = getInvitationUrl(token);
    const safeEmail = escapeHtml(email);

    await sendEmail({
      to: email,
      subject: 'Your BetaMezmur administrator invitation',
      text:
        `You have been invited to join BetaMezmur as ${input.role}. ` +
        `Accept your invitation within 24 hours: ${invitationUrl}`,
      html: `
        <h2>Welcome to BetaMezmur</h2>
        <p>You have been invited to join as <strong>${input.role}</strong>.</p>
        <p>Email: ${safeEmail}</p>
        <p>This invitation expires in 24 hours and can only be used once.</p>
        <p><a href="${escapeHtml(invitationUrl)}">Accept invitation</a></p>
      `,
    });
  } catch (error) {
    // Do not leave an invitation pending if its email could not be sent.
    await pool.query(
      `UPDATE admin_invitations
       SET revoked_at = NOW()
       WHERE id = $1
         AND accepted_at IS NULL
         AND revoked_at IS NULL`,
      [invitationId],
    );

    throw new InvitationError(
      'The invitation email could not be sent. Please try again.',
      503,
    );
  }
}

export async function acceptAdminInvitation(input: {
  token: string;
  fullName: string;
  password: string;
}): Promise<{ id: string; fullName: string; email: string; role: string }> {
  if (!/^[a-f0-9]{64}$/i.test(input.token)) {
    throw new InvitationError('Invalid invitation token.', 400);
  }

  const fullName = input.fullName.trim();

  if (fullName.length < 2 || fullName.length > 150) {
    throw new InvitationError(
      'Full name must be between 2 and 150 characters.',
      400,
    );
  }

  if (input.password.length < 8 || input.password.length > 72) {
    throw new InvitationError(
      'Password must be between 8 and 72 characters.',
      400,
    );
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const invitationResult = await client.query(
      `SELECT
         ai.id,
         ai.email,
         ai.role_id,
         ai.language_id,
         ai.expires_at,
         ai.accepted_at,
         ai.revoked_at,
         r.name AS role
       FROM admin_invitations ai
       INNER JOIN roles r ON r.id = ai.role_id
       WHERE ai.token_hash = $1
       FOR UPDATE OF ai`,
      [hashToken(input.token)],
    );

    if (invitationResult.rowCount !== 1) {
      throw new InvitationError('Invalid invitation token.', 400);
    }

    const invitation = invitationResult.rows[0];

    if (invitation.accepted_at || invitation.revoked_at) {
      throw new InvitationError(
        'This invitation has already been used or revoked.',
        409,
      );
    }

    if (new Date(invitation.expires_at).getTime() <= Date.now()) {
      await client.query(
        `UPDATE admin_invitations
         SET revoked_at = NOW()
         WHERE id = $1`,
        [invitation.id],
      );

      await client.query('COMMIT');

      throw new InvitationError('This invitation has expired.', 410);
    }

    if (!['LANGUAGE_ADMIN', 'MINOR_ADMIN'].includes(invitation.role)) {
      throw new Error('Invalid administrator invitation role.');
    }

    const userResult = await client.query(
      `INSERT INTO users (
         full_name,
         email,
         password_hash,
         role_id,
         status
       )
       VALUES ($1, $2, $3, $4, 'ACTIVE')
       RETURNING id, full_name, email`,
      [fullName, invitation.email, passwordHash, invitation.role_id],
    );

    const user = userResult.rows[0];
    const assignmentTable =
      invitation.role === 'LANGUAGE_ADMIN' ? 'language_admins' : 'minor_admins';

    await client.query(
      `INSERT INTO ${assignmentTable} (user_id, language_id)
       VALUES ($1, $2)`,
      [user.id, invitation.language_id],
    );

    await client.query(
      `UPDATE admin_invitations
       SET accepted_user_id = $1,
           accepted_at = NOW()
       WHERE id = $2`,
      [user.id, invitation.id],
    );

    await client.query('COMMIT');

    return {
      id: String(user.id),
      fullName: user.full_name,
      email: user.email,
      role: invitation.role,
    };
  } catch (error) {
    // The expired-invitation branch already committed its revocation.
    if (!(error instanceof InvitationError && error.statusCode === 410)) {
      await client.query('ROLLBACK');
    }

    if (error instanceof InvitationError) {
      throw error;
    }

    if (isUniqueViolation(error)) {
      throw new InvitationError(
        'An account or assignment already exists for this invitation.',
        409,
      );
    }

    throw error;
  } finally {
    client.release();
  }
}
