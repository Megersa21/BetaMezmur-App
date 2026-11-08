import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../config/database.js';
import { AuthError } from './auth.service.js';
import { sendEmail } from './email.service.js';

const SALT_ROUNDS = 12;
const RESET_TOKEN_EXPIRY_MINUTES = 30;

function generateResetToken(): string {
  return randomBytes(32).toString('hex');
}

function hashResetToken(token: string): string {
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

function getPasswordResetUrl(token: string): URL {
  const resetBaseUrl = process.env.PASSWORD_RESET_BASE_URL;

  if (!resetBaseUrl) {
    throw new Error('PASSWORD_RESET_BASE_URL is not configured.');
  }

  const resetUrl = new URL(resetBaseUrl);

  if (
    !['https:', 'http:'].includes(resetUrl.protocol) ||
    (process.env.NODE_ENV === 'production' && resetUrl.protocol !== 'https:') ||
    resetUrl.username ||
    resetUrl.password
  ) {
    throw new Error('PASSWORD_RESET_BASE_URL is invalid or insecure.');
  }

  resetUrl.searchParams.set('token', token);
  return resetUrl;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();

  // Validate configuration before creating a reset token.
  const rawToken = generateResetToken();
  const tokenHash = hashResetToken(rawToken);
  const resetUrl = getPasswordResetUrl(rawToken);

  const client = await pool.connect();

  let user:
    | {
        id: number;
        full_name: string;
        email: string;
      }
    | undefined;

  try {
    await client.query('BEGIN');

    const userResult = await client.query(
      `SELECT id, full_name, email
       FROM users
       WHERE email = $1
         AND status = 'ACTIVE'
       FOR UPDATE`,
      [normalizedEmail],
    );

    if (userResult.rowCount !== 1) {
      await client.query('COMMIT');
      return;
    }

    const foundUser = userResult.rows[0];

    if (!foundUser) {
      await client.query('COMMIT');
      return;
    }

    user = foundUser;

    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE user_id = $1
         AND used_at IS NULL`,
      [foundUser.id],
    );

    await client.query(
      `INSERT INTO password_reset_tokens (
         user_id,
         token_hash,
         expires_at
       )
       VALUES (
         $1,
         $2,
         NOW() + ($3 * INTERVAL '1 minute')
       )`,
      [foundUser.id, tokenHash, RESET_TOKEN_EXPIRY_MINUTES],
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  if (!user) {
    return;
  }

  const safeName = escapeHtml(user.full_name);
  const safeResetUrl = escapeHtml(resetUrl.toString());

  try {
    await sendEmail({
      to: user.email,
      subject: 'BetaMezmur Password Reset',
      text: `Hello ${user.full_name}, use this link to reset your password: ${resetUrl.toString()}. This link expires in 30 minutes.`,
      html: `
        <h2>Password Reset</h2>
        <p>Hello ${safeName},</p>
        <p>We received a request to reset your BetaMezmur password.</p>
        <p><a href="${safeResetUrl}">Reset Password</a></p>
        <p>This link expires in 30 minutes.</p>
        <p>If you did not request this, you can ignore this email.</p>
      `,
    });
  } catch (error) {
    // Invalidate the token if email delivery fails.
    try {
      await pool.query(
        `UPDATE password_reset_tokens
         SET used_at = NOW()
         WHERE token_hash = $1
           AND used_at IS NULL`,
        [tokenHash],
      );
    } catch (cleanupError) {
      console.error(
        'Failed to invalidate password-reset token after email delivery failure.',
        cleanupError,
      );
    }

    // Log the delivery failure without exposing account information to the API caller.
    console.error('Password-reset email delivery failed.', error);
  }
}

export async function resetUserPassword(
  token: string,
  newPassword: string,
): Promise<void> {
  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new AuthError('Invalid or expired password-reset token.', 400);
  }

  if (newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72) {
    throw new AuthError(
      'Password must contain at least 8 characters and cannot exceed 72 bytes.',
      400,
    );
  }

  const tokenHash = hashResetToken(token);
  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const tokenResult = await client.query(
      `SELECT id, user_id, expires_at, used_at
       FROM password_reset_tokens
       WHERE token_hash = $1
       FOR UPDATE`,
      [tokenHash],
    );

    if (tokenResult.rowCount !== 1) {
      throw new AuthError('Invalid or expired password-reset token.', 400);
    }

    const resetToken = tokenResult.rows[0];

    if (
      resetToken.used_at ||
      new Date(resetToken.expires_at).getTime() <= Date.now()
    ) {
      throw new AuthError('Invalid or expired password-reset token.', 400);
    }

    const userResult = await client.query(
      `SELECT id
       FROM users
       WHERE id = $1
         AND status = 'ACTIVE'
       FOR UPDATE`,
      [resetToken.user_id],
    );

    if (userResult.rowCount !== 1) {
      throw new AuthError('Invalid or expired password-reset token.', 400);
    }

    await client.query(
      `UPDATE users
       SET password_hash = $1
       WHERE id = $2`,
      [passwordHash, resetToken.user_id],
    );

    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE user_id = $1
         AND used_at IS NULL`,
      [resetToken.user_id],
    );

    await client.query(
      `UPDATE refresh_token_sessions
       SET revoked_at = NOW(),
           revocation_reason = 'PASSWORD_RESET'
       WHERE user_id = $1
         AND revoked_at IS NULL`,
      [resetToken.user_id],
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
