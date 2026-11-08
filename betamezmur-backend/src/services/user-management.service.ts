import { pool } from '../config/database.js';
import type { ListUsersQuery } from '../validators/user-management.validator.ts';

export interface ManagedUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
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
