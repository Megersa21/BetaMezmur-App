import { pool } from '../config/database.js';
import type { PoolClient } from 'pg';
import type { ListUsersQuery } from '../validators/user-management.validator.ts';

export interface ManagedUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  createdAt: string;
  updatedAt: string;
  languages: {
    id: string;
    name: string;
    code: string;
  }[];
}

export interface UserPagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ListUsersResult {
  users: ManagedUser[];
  pagination: UserPagination;
}

export async function listUsers(
  filters: ListUsersQuery,
): Promise<ListUsersResult> {
  const { page, limit, q, role, status } = filters;

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (q) {
    values.push(`%${q}%`);
    const searchParameter = `$${values.length}`;

    conditions.push(
      `(u.full_name ILIKE ${searchParameter} OR u.email ILIKE ${searchParameter})`,
    );
  }

  if (role) {
    values.push(role);
    conditions.push(`r.name = $${values.length}`);
  }

  if (status) {
    values.push(status);
    conditions.push(`u.status = $${values.length}`);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  // Count matching users separately for accurate pagination.
  const countQuery = `
    SELECT COUNT(*)::int AS total
    FROM users u
    JOIN roles r ON r.id = u.role_id
    ${whereClause}
  `;

  const countResult = await pool.query<{ total: number }>(countQuery, values);

  const totalItems = countResult.rows[0]?.total ?? 0;
  const totalPages = Math.ceil(totalItems / limit);
  const offset = (page - 1) * limit;

  // Add pagination parameters after the filter parameters.
  const listValues: unknown[] = [...values, limit, offset];

  const limitParameter = `$${listValues.length - 1}`;
  const offsetParameter = `$${listValues.length}`;

  // Retrieve users and their assigned languages.
  const listQuery = `
    SELECT
      u.id::text AS id,
      u.full_name AS "fullName",
      u.email,
      r.name AS role,
      u.status,
      u.created_at AS "createdAt",
      u.updated_at AS "updatedAt",
      COALESCE(
        language_data.languages,
        '[]'::json
      ) AS languages
    FROM users u
    JOIN roles r ON r.id = u.role_id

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
      FROM language_admins la
      JOIN languages l ON l.id = la.language_id
      WHERE la.user_id = u.id
    ) AS language_data ON TRUE

    ${whereClause}

    ORDER BY u.created_at DESC, u.id DESC
    LIMIT ${limitParameter}
    OFFSET ${offsetParameter}
  `;

  const usersResult = await pool.query<ManagedUser>(listQuery, listValues);

  return {
    users: usersResult.rows,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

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
      `SELECT id FROM roles WHERE name = $1`,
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
