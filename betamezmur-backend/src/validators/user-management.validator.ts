import { z } from 'zod';
import type { PoolClient } from 'pg';
import { pool } from '../config/database.js';
export const listUsersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  q: z.string().trim().min(1).max(100).optional(),

  role: z
    .enum(['SUPER_ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN', 'ORDINARY_USER'])
    .optional(),

  status: z.enum(['PENDING', 'ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
});

export const getUserParamsSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, {
    message: 'User ID must be a positive integer.',
  }),
});

export type ListUsersQuery = z.infer<typeof listUsersSchema>;

export type GetUserParams = z.infer<typeof getUserParamsSchema>;
export const approveUserSchema = z.object({
  role: z.enum(['SUPER_ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN']),

  languageIds: z.array(z.string().regex(/^[1-9]\d*$/)).default([]),
});

export async function approvePendingUser(input: {
  userId: string;
  role: 'SUPER_ADMIN' | 'LANGUAGE_ADMIN' | 'MINOR_ADMIN';
  languageIds: string[];
}): Promise<void> {
  const client: PoolClient = await pool.connect();

  try {
    await client.query('BEGIN');

    const userResult = await client.query(
      `SELECT id, status
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [input.userId],
    );

    if (userResult.rowCount !== 1) {
      throw new Error('User not found.');
    }

    if (userResult.rows[0].status !== 'PENDING') {
      throw new Error('Only pending users can be approved.');
    }

    if (input.role === 'LANGUAGE_ADMIN' && input.languageIds.length === 0) {
      throw new Error(
        'A Language Admin must have at least one assigned language.',
      );
    }

    if (input.role !== 'LANGUAGE_ADMIN' && input.languageIds.length > 0) {
      throw new Error('Only Language Admins can receive language assignments.');
    }

    const languageIds = [...new Set(input.languageIds)];

    if (languageIds.length !== input.languageIds.length) {
      throw new Error('Duplicate language assignments are not allowed.');
    }

    if (languageIds.length > 0) {
      const languageResult = await client.query(
        `SELECT id
         FROM languages
         WHERE id = ANY($1::bigint[])
           AND is_active = TRUE`,
        [languageIds],
      );

      if (languageResult.rowCount !== languageIds.length) {
        throw new Error(
          'One or more selected languages are invalid or inactive.',
        );
      }
    }

    const roleResult = await client.query(
      `SELECT id
       FROM roles
       WHERE name = $1`,
      [input.role],
    );

    if (roleResult.rowCount !== 1) {
      throw new Error('Selected role does not exist.');
    }

    await client.query(
      `UPDATE users
       SET role_id = $1,
           status = 'ACTIVE',
           updated_at = NOW()
       WHERE id = $2`,
      [roleResult.rows[0].id, input.userId],
    );

    for (const languageId of languageIds) {
      await client.query(
        `INSERT INTO language_admins (user_id, language_id)
         VALUES ($1, $2)`,
        [input.userId, languageId],
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
