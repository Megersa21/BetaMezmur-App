import { createHash, randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { PoolClient } from 'pg';

import { pool } from '../config/database.js';

const SALT_ROUNDS = 12;

const ACCESS_TOKEN_EXPIRES_IN = (process.env.JWT_ACCESS_EXPIRES_IN ||
  '15m') as SignOptions['expiresIn'];

const REFRESH_TOKEN_EXPIRES_DAYS = Number(
  process.env.REFRESH_TOKEN_EXPIRES_DAYS || 30,
);

export interface AuthLanguage {
  id: string;
  name: string;
  code: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  languages: AuthLanguage[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthUser;
}

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

function getJwtSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret || secret.length < 64) {
    throw new Error(
      'JWT_ACCESS_SECRET must be configured with a strong secret.',
    );
  }

  return secret;
}

function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function generateRefreshToken(): string {
  return randomBytes(64).toString('hex');
}

function getRefreshExpiry(): Date {
  if (
    !Number.isInteger(REFRESH_TOKEN_EXPIRES_DAYS) ||
    REFRESH_TOKEN_EXPIRES_DAYS < 1
  ) {
    throw new Error('REFRESH_TOKEN_EXPIRES_DAYS must be a positive integer.');
  }

  return new Date(
    Date.now() + REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  );
}

function generateAccessToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    getJwtSecret(),
    {
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
    },
  );
}

function createAuthResponse(user: AuthUser, refreshToken: string): AuthTokens {
  return {
    accessToken: generateAccessToken(user),
    refreshToken,
    tokenType: 'Bearer',
    expiresIn: ACCESS_TOKEN_EXPIRES_IN as string,
    user,
  };
}

function mapUser(row: {
  id: string;
  full_name: string;
  email: string;
  role: string;
  languages?: AuthLanguage[] | null;
}): AuthUser {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    languages: row.languages ?? [],
  };
}

async function insertRefreshSession(
  client: PoolClient,
  userId: string,
  refreshToken: string,
  tokenFamily: string,
  userAgent?: string,
): Promise<string> {
  const result = await client.query(
    `INSERT INTO refresh_token_sessions (
       user_id,
       token_hash,
       token_family,
       expires_at,
       user_agent
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [
      userId,
      hashRefreshToken(refreshToken),
      tokenFamily,
      getRefreshExpiry(),
      userAgent || null,
    ],
  );

  return String(result.rows[0].id);
}

export async function registerUser(input: {
  fullName: string;
  email: string;
  password: string;
  userAgent?: string;
}): Promise<AuthTokens> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();

  if (fullName.length < 2 || fullName.length > 150) {
    throw new AuthError('Full name must be between 2 and 150 characters.', 400);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    throw new AuthError('Please provide a valid email address.', 400);
  }

  if (input.password.length < 8 || input.password.length > 72) {
    throw new AuthError('Password must be between 8 and 72 characters.', 400);
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const refreshToken = generateRefreshToken();
  const tokenFamily = randomUUID();

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userResult = await client.query(
      `INSERT INTO users (
         full_name,
         email,
         password_hash,
         role_id
       )
       SELECT $1, $2, $3, id
       FROM roles
       WHERE name = 'ORDINARY_USER'
       RETURNING id, full_name, email`,
      [fullName, email, passwordHash],
    );

    if (userResult.rowCount !== 1) {
      throw new Error('ORDINARY_USER role is missing from the database.');
    }

    const user = mapUser({
      ...userResult.rows[0],
      role: 'ORDINARY_USER',
    });

    await insertRefreshSession(
      client,
      user.id,
      refreshToken,
      tokenFamily,
      input.userAgent,
    );

    await client.query('COMMIT');

    return createAuthResponse(user, refreshToken);
  } catch (error) {
    await client.query('ROLLBACK');

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new AuthError('An account with this email already exists.', 409);
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function registerAdminApplicant(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{
  id: string;
  fullName: string;
  email: string;
  status: 'PENDING';
}> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `INSERT INTO users (
         full_name,
         email,
         password_hash,
         role_id,
         status
       )
       SELECT $1, $2, $3, id, 'PENDING'
       FROM roles
       WHERE name = 'ORDINARY_USER'
       RETURNING
         id::text AS id,
         full_name AS "fullName",
         email,
         status`,
      [fullName, email, passwordHash],
    );

    if (result.rowCount !== 1) {
      throw new Error('ORDINARY_USER role is missing from the database.');
    }

    await client.query('COMMIT');

    return {
      ...result.rows[0],
      status: 'PENDING',
    };
  } catch (error) {
    await client.query('ROLLBACK');

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new AuthError('An account with this email already exists.', 409);
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function loginUser(input: {
  email: string;
  password: string;
  userAgent?: string;
}): Promise<AuthTokens> {
  const email = input.email.trim().toLowerCase();

  const result = await pool.query(
    `SELECT
       u.id::text AS id,
       u.full_name,
       u.email,
       u.password_hash,
       u.status,
       r.name AS role,
       COALESCE(language_data.languages, '[]'::json) AS languages
     FROM users u
     INNER JOIN roles r ON r.id = u.role_id

     LEFT JOIN LATERAL (
       SELECT
         json_agg(
           json_build_object(
             'id', l.id::text,
             'name', l.name,
             'code', l.code
           )
           ORDER BY l.name
         ) AS languages
       FROM languages l
       WHERE r.name IN ('LANGUAGE_ADMIN', 'MINOR_ADMIN')
         AND l.is_active = TRUE
         AND l.code IN ('am', 'om')
         AND (
           EXISTS (
             SELECT 1
             FROM language_admins la
             WHERE la.user_id = u.id
               AND la.language_id = l.id
           )
           OR
           EXISTS (
             SELECT 1
             FROM minor_admins ma
             WHERE ma.user_id = u.id
               AND ma.language_id = l.id
           )
         )
     ) AS language_data ON TRUE

     WHERE u.email = $1`,
    [email],
  );

  if (result.rowCount !== 1) {
    throw new AuthError('Invalid email or password.', 401);
  }

  const row = result.rows[0];

  const passwordMatches = await bcrypt.compare(
    input.password,
    row.password_hash,
  );

  if (!passwordMatches) {
    throw new AuthError('Invalid email or password.', 401);
  }

  if (row.status !== 'ACTIVE') {
    throw new AuthError('This account is not active.', 403);
  }

  const user = mapUser(row);
  const refreshToken = generateRefreshToken();
  const tokenFamily = randomUUID();

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await insertRefreshSession(
      client,
      user.id,
      refreshToken,
      tokenFamily,
      input.userAgent,
    );

    await client.query('COMMIT');

    return createAuthResponse(user, refreshToken);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function refreshUserSession(
  suppliedToken: string,
  userAgent?: string,
): Promise<AuthTokens> {
  if (!/^[a-f0-9]{128}$/i.test(suppliedToken)) {
    throw new AuthError('Invalid refresh token.', 401);
  }

  const client = await pool.connect();

  let result: AuthTokens | undefined;
  let failure: AuthError | undefined;

  try {
    await client.query('BEGIN');

    const sessionResult = await client.query(
      `SELECT
         id,
         user_id,
         token_family,
         expires_at,
         revoked_at
       FROM refresh_token_sessions
       WHERE token_hash = $1
       FOR UPDATE`,
      [hashRefreshToken(suppliedToken)],
    );

    if (sessionResult.rowCount !== 1) {
      failure = new AuthError('Invalid refresh token.', 401);
    } else {
      const session = sessionResult.rows[0];

      if (session.revoked_at) {
        await client.query(
          `UPDATE refresh_token_sessions
           SET revoked_at = COALESCE(revoked_at, NOW()),
               revocation_reason = 'TOKEN_REUSE'
           WHERE token_family = $1`,
          [session.token_family],
        );

        failure = new AuthError(
          'Refresh token reuse detected. Please log in again.',
          401,
        );
      } else if (new Date(session.expires_at).getTime() <= Date.now()) {
        await client.query(
          `UPDATE refresh_token_sessions
           SET revoked_at = NOW(),
               revocation_reason = 'EXPIRED'
           WHERE id = $1`,
          [session.id],
        );

        failure = new AuthError('Refresh token has expired.', 401);
      } else {
        const userResult = await client.query(
          `SELECT
             u.id::text AS id,
             u.full_name,
             u.email,
             u.status,
             r.name AS role,
             COALESCE(language_data.languages, '[]'::json) AS languages
           FROM users u
           INNER JOIN roles r ON r.id = u.role_id

           LEFT JOIN LATERAL (
             SELECT
               json_agg(
                 json_build_object(
                   'id', l.id::text,
                   'name', l.name,
                   'code', l.code
                 )
                 ORDER BY l.name
               ) AS languages
             FROM languages l
             WHERE r.name IN ('LANGUAGE_ADMIN', 'MINOR_ADMIN')
               AND l.is_active = TRUE
               AND l.code IN ('am', 'om')
               AND (
                 EXISTS (
                   SELECT 1
                   FROM language_admins la
                   WHERE la.user_id = u.id
                     AND la.language_id = l.id
                 )
                 OR
                 EXISTS (
                   SELECT 1
                   FROM minor_admins ma
                   WHERE ma.user_id = u.id
                     AND ma.language_id = l.id
                 )
               )
           ) AS language_data ON TRUE

           WHERE u.id = $1
           FOR UPDATE OF u`,
          [session.user_id],
        );

        if (
          userResult.rowCount !== 1 ||
          userResult.rows[0].status !== 'ACTIVE'
        ) {
          await client.query(
            `UPDATE refresh_token_sessions
             SET revoked_at = NOW(),
                 revocation_reason = 'ACCOUNT_INACTIVE'
             WHERE token_family = $1
               AND revoked_at IS NULL`,
            [session.token_family],
          );

          failure = new AuthError('This account is not active.', 403);
        } else {
          const user = mapUser(userResult.rows[0]);
          const newRefreshToken = generateRefreshToken();

          const newSessionId = await insertRefreshSession(
            client,
            user.id,
            newRefreshToken,
            session.token_family,
            userAgent,
          );

          await client.query(
            `UPDATE refresh_token_sessions
             SET revoked_at = NOW(),
                 last_used_at = NOW(),
                 revocation_reason = 'ROTATED',
                 replaced_by_session_id = $2
             WHERE id = $1`,
            [session.id, newSessionId],
          );

          result = createAuthResponse(user, newRefreshToken);
        }
      }
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  if (failure) {
    throw failure;
  }

  if (!result) {
    throw new AuthError('Unable to refresh session.', 500);
  }

  return result;
}

export async function logoutUser(suppliedToken: string): Promise<void> {
  if (!/^[a-f0-9]{128}$/i.test(suppliedToken)) {
    throw new AuthError('Invalid refresh token.', 401);
  }

  await pool.query(
    `UPDATE refresh_token_sessions
     SET revoked_at = NOW(),
         revocation_reason = 'LOGOUT'
     WHERE token_hash = $1
       AND revoked_at IS NULL`,
    [hashRefreshToken(suppliedToken)],
  );
}
