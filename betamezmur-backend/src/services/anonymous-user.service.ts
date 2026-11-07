import { randomUUID } from 'node:crypto';
import { pool } from '../config/database.js';

export interface AnonymousUser {
  id: string;
  anonymousId: string;
  createdAt: Date;
}

export async function registerAnonymousUser(): Promise<AnonymousUser> {
  const anonymousId = randomUUID();

  const result = await pool.query<{
    id: string;
    anonymous_id: string;
    created_at: Date;
  }>(
    `INSERT INTO anonymous_users (anonymous_id)
     VALUES ($1)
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
