import { pool } from '../config/database.js';

export interface AnonymousUser {
  id: string;
  anonymousId: string;
  createdAt: Date;
}

export async function registerAnonymousUser(
  anonymousId: string,
): Promise<AnonymousUser> {
  const result = await pool.query<{
    id: string;
    anonymous_id: string;
    created_at: Date;
  }>(
    `INSERT INTO anonymous_users (anonymous_id)
     VALUES ($1)
     ON CONFLICT (anonymous_id)
     DO UPDATE SET last_seen_at = NOW()
     RETURNING id, anonymous_id, created_at`,
    [anonymousId],
  );

  const user = result.rows[0];

  if (!user) {
    throw new Error('Anonymous user registration failed.');
  }

  return {
    id: user.id,
    anonymousId: user.anonymous_id,
    createdAt: user.created_at,
  };
}
