import { pool } from '../config/database';

export class InvitationManagementError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'InvitationManagementError';
  }
}

type AdminRole = 'SUPER_ADMIN' | 'LANGUAGE_ADMIN' | 'MINOR_ADMIN';

type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';

interface ListInvitationsInput {
  userId: string;
  userRole: AdminRole;
  page?: number;
  limit?: number;
  status?: InvitationStatus;
}

interface RevokeInvitationInput {
  invitationId: string;
  userId: string;
  userRole: AdminRole;
}

function validateAdminRole(role: string): asserts role is AdminRole {
  if (role !== 'SUPER_ADMIN' && role !== 'LANGUAGE_ADMIN') {
    throw new InvitationManagementError(
      'You are not authorized to manage invitations.',
      403,
    );
  }
}

export async function listAdminInvitations(input: ListInvitationsInput) {
  validateAdminRole(input.userRole);

  const page = Math.max(1, Math.floor(input.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.floor(input.limit ?? 20)));
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (input.userRole === 'LANGUAGE_ADMIN') {
    values.push(input.userId);

    conditions.push(`
      EXISTS (
        SELECT 1
        FROM language_admins la
        WHERE la.user_id = $${values.length}
          AND la.language_id = ai.language_id
      )
      AND invited_role.name = 'MINOR_ADMIN'
    `);
  }

  if (input.status) {
    values.push(input.status);

    conditions.push(`
      CASE
        WHEN ai.accepted_at IS NOT NULL THEN 'ACCEPTED'
        WHEN ai.revoked_at IS NOT NULL THEN 'REVOKED'
        WHEN ai.expires_at <= NOW() THEN 'EXPIRED'
        ELSE 'PENDING'
      END = $${values.length}
    `);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const countResult = await pool.query(
    `
      SELECT COUNT(*)::int AS total
      FROM admin_invitations ai
      JOIN roles invited_role ON invited_role.id = ai.role_id
      ${whereClause}
    `,
    values,
  );

  const total = countResult.rows[0].total as number;

  const listValues = [...values, limit, offset];

  const result = await pool.query(
    `
      SELECT
        ai.id,
        ai.email,
        invited_role.name AS invited_role,
        l.name AS language_name,
        l.code AS language_code,
        inviter.full_name AS invited_by,
        accepted.full_name AS accepted_by,
        ai.expires_at,
        ai.accepted_at,
        ai.revoked_at,
        ai.created_at,
        CASE
          WHEN ai.accepted_at IS NOT NULL THEN 'ACCEPTED'
          WHEN ai.revoked_at IS NOT NULL THEN 'REVOKED'
          WHEN ai.expires_at <= NOW() THEN 'EXPIRED'
          ELSE 'PENDING'
        END AS status
      FROM admin_invitations ai
      JOIN roles invited_role ON invited_role.id = ai.role_id
      JOIN languages l ON l.id = ai.language_id
      JOIN users inviter ON inviter.id = ai.invited_by_user_id
      LEFT JOIN users accepted ON accepted.id = ai.accepted_user_id
      ${whereClause}
      ORDER BY ai.created_at DESC, ai.id DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `,
    listValues,
  );

  return {
    invitations: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function revokeAdminInvitation(
  input: RevokeInvitationInput,
): Promise<void> {
  validateAdminRole(input.userRole);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const invitationResult = await client.query(
      `
        SELECT
          ai.id,
          ai.role_id,
          ai.language_id,
          ai.accepted_at,
          ai.revoked_at,
          ai.expires_at,
          invited_role.name AS invited_role
        FROM admin_invitations ai
        JOIN roles invited_role ON invited_role.id = ai.role_id
        WHERE ai.id = $1
        FOR UPDATE OF ai
      `,
      [input.invitationId],
    );

    if (invitationResult.rowCount === 0) {
      throw new InvitationManagementError('Invitation not found.', 404);
    }

    const invitation = invitationResult.rows[0];

    if (invitation.accepted_at) {
      throw new InvitationManagementError(
        'An accepted invitation cannot be revoked.',
        409,
      );
    }

    if (invitation.revoked_at) {
      throw new InvitationManagementError(
        'This invitation has already been revoked.',
        409,
      );
    }

    if (new Date(invitation.expires_at).getTime() <= Date.now()) {
      throw new InvitationManagementError(
        'An expired invitation cannot be revoked.',
        409,
      );
    }

    if (
      input.userRole === 'LANGUAGE_ADMIN' &&
      invitation.invited_role !== 'MINOR_ADMIN'
    ) {
      throw new InvitationManagementError(
        'Language Admins can only revoke Minor Admin invitations.',
        403,
      );
    }

    if (input.userRole === 'LANGUAGE_ADMIN') {
      const assignment = await client.query(
        `
          SELECT 1
          FROM language_admins
          WHERE user_id = $1
            AND language_id = $2
          LIMIT 1
        `,
        [input.userId, invitation.language_id],
      );

      if (assignment.rowCount === 0) {
        throw new InvitationManagementError(
          'You cannot manage invitations for this language.',
          403,
        );
      }
    }

    await client.query(
      `
        UPDATE admin_invitations
        SET revoked_at = NOW()
        WHERE id = $1
          AND accepted_at IS NULL
          AND revoked_at IS NULL
      `,
      [input.invitationId],
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
