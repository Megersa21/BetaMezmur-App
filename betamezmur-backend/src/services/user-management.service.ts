import { pool } from '../config/database.js';
import type { PoolClient } from 'pg';

import type {
  ListUsersQuery,
  UpdateUserRoleInput,
} from '../validators/user-management.validator.js';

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
  categories: {
    id: string;
    name: string;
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

// ======================================================
// USER LIST
// ======================================================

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

  const listValues: unknown[] = [...values, limit, offset];

  const limitParameter = `$${listValues.length - 1}`;
  const offsetParameter = `$${listValues.length}`;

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
      ) AS languages,

      COALESCE(
        category_data.categories,
        '[]'::json
      ) AS categories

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
      FROM (
        SELECT language_id
        FROM language_admins
        WHERE user_id = u.id

        UNION

        SELECT language_id
        FROM minor_admins
        WHERE user_id = u.id
      ) assigned_languages
      JOIN languages l ON l.id = assigned_languages.language_id
    ) AS language_data ON TRUE

    LEFT JOIN LATERAL (
      SELECT
        json_agg(
          json_build_object(
            'id', c.id::text,
            'name', ct.name
          )
          ORDER BY ct.name
        ) AS categories
      FROM minor_admin_categories mca
      JOIN categories c ON c.id = mca.category_id
      JOIN category_translations ct
        ON ct.category_id = mca.category_id
       AND ct.language_id = mca.language_id
      WHERE mca.user_id = u.id
    ) AS category_data ON TRUE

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

// ======================================================
// LANGUAGE ASSIGNMENT VALIDATION
// ======================================================

async function validateLanguageAssignments(
  client: PoolClient,
  role: string,
  languageIds: string[],
): Promise<string[]> {
  const uniqueLanguageIds = [...new Set(languageIds)];

  if (uniqueLanguageIds.length !== languageIds.length) {
    throw new Error('Duplicate language assignments are not allowed.');
  }

  const requiresLanguage = role === 'LANGUAGE_ADMIN' || role === 'MINOR_ADMIN';

  if (requiresLanguage && uniqueLanguageIds.length !== 1) {
    throw new Error(
      'Language Admins and Minor Admins must have exactly one assigned hymn language.',
    );
  }

  if (!requiresLanguage && uniqueLanguageIds.length !== 0) {
    throw new Error(
      'Super Admins and Ordinary Users cannot receive language assignments.',
    );
  }

  if (uniqueLanguageIds.length === 0) {
    return [];
  }

  const languageResult = await client.query(
    `SELECT id
     FROM languages
     WHERE id = ANY($1::bigint[])
       AND is_active = TRUE
       AND code IN ('am', 'om')`,
    [uniqueLanguageIds],
  );

  if (languageResult.rowCount !== uniqueLanguageIds.length) {
    throw new Error(
      'Select exactly one active Amharic or Afaan Oromoo language.',
    );
  }

  return uniqueLanguageIds;
}

// ======================================================
// CATEGORY ASSIGNMENT VALIDATION
// ======================================================

async function validateCategoryAssignments(
  client: PoolClient,
  role: string,
  languageIds: string[],
  categoryIds: string[],
): Promise<string[]> {
  const uniqueCategoryIds = [...new Set(categoryIds)];

  if (uniqueCategoryIds.length !== categoryIds.length) {
    throw new Error('Duplicate category assignments are not allowed.');
  }

  if (role !== 'MINOR_ADMIN') {
    if (uniqueCategoryIds.length > 0) {
      throw new Error('Only Minor Admins can receive category assignments.');
    }

    return [];
  }

  if (uniqueCategoryIds.length === 0) {
    throw new Error('A Minor Admin must have at least one assigned category.');
  }

  if (languageIds.length !== 1) {
    throw new Error('Assign exactly one language before assigning categories.');
  }

  const categoryResult = await client.query(
    `SELECT c.id
     FROM categories c
     JOIN category_translations ct
       ON ct.category_id = c.id
     WHERE c.id = ANY($1::bigint[])
       AND ct.language_id = $2
       AND c.is_active = TRUE`,
    [uniqueCategoryIds, languageIds[0]],
  );

  if (categoryResult.rowCount !== uniqueCategoryIds.length) {
    throw new Error(
      'Every assigned category must be active and have a translation in the Minor Admin’s assigned language.',
    );
  }

  return uniqueCategoryIds;
}

// ======================================================
// SAVE ROLE, LANGUAGE AND CATEGORY ASSIGNMENTS
// ======================================================

async function saveRoleAndAssignments(
  client: PoolClient,
  userId: string,
  role: string,
  languageIds: string[],
  categoryIds: string[],
): Promise<void> {
  const roleResult = await client.query(
    `SELECT id
     FROM roles
     WHERE name = $1`,
    [role],
  );

  if (roleResult.rowCount !== 1) {
    throw new Error('Selected role does not exist.');
  }

  // Remove previous assignments.
  // Category assignments also cascade when the Minor Admin row is deleted.
  await client.query(
    `DELETE FROM language_admins
     WHERE user_id = $1`,
    [userId],
  );

  await client.query(
    `DELETE FROM minor_admins
     WHERE user_id = $1`,
    [userId],
  );

  await client.query(
    `UPDATE users
     SET role_id = $1,
         updated_at = NOW()
     WHERE id = $2`,
    [roleResult.rows[0].id, userId],
  );

  if (role === 'LANGUAGE_ADMIN') {
    await client.query(
      `INSERT INTO language_admins (user_id, language_id)
       VALUES ($1, $2)`,
      [userId, languageIds[0]],
    );
  }

  if (role === 'MINOR_ADMIN') {
    await client.query(
      `INSERT INTO minor_admins (user_id, language_id)
       VALUES ($1, $2)`,
      [userId, languageIds[0]],
    );

    for (const categoryId of categoryIds) {
      await client.query(
        `INSERT INTO minor_admin_categories
           (user_id, category_id, language_id)
         VALUES ($1, $2, $3)`,
        [userId, categoryId, languageIds[0]],
      );
    }
  }
}

// ======================================================
// APPROVE PENDING USER
// ======================================================

export async function approvePendingUser(input: {
  userId: string;
  role: 'SUPER_ADMIN' | 'LANGUAGE_ADMIN' | 'MINOR_ADMIN';
  languageIds: string[];
  categoryIds?: string[];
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

    const languageIds = await validateLanguageAssignments(
      client,
      input.role,
      input.languageIds,
    );

    const categoryIds = await validateCategoryAssignments(
      client,
      input.role,
      languageIds,
      input.categoryIds ?? [],
    );

    await saveRoleAndAssignments(
      client,
      input.userId,
      input.role,
      languageIds,
      categoryIds,
    );

    await client.query(
      `UPDATE users
       SET status = 'ACTIVE',
           updated_at = NOW()
       WHERE id = $1`,
      [input.userId],
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// UPDATE EXISTING USER ROLE
// ======================================================

export async function updateUserRole(input: {
  userId: string;
  role: UpdateUserRoleInput['role'];
  languageIds: string[];
  categoryIds?: string[];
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

    if (userResult.rows[0].status === 'PENDING') {
      throw new Error(
        'Pending users must be approved before their role can be changed.',
      );
    }

    const languageIds = await validateLanguageAssignments(
      client,
      input.role,
      input.languageIds,
    );

    const categoryIds = await validateCategoryAssignments(
      client,
      input.role,
      languageIds,
      input.categoryIds ?? [],
    );

    await saveRoleAndAssignments(
      client,
      input.userId,
      input.role,
      languageIds,
      categoryIds,
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// SHARED ACCOUNT MANAGEMENT PROTECTION
// ======================================================

async function lockActiveSuperAdmins(client: PoolClient): Promise<number> {
  const result = await client.query(
    `SELECT u.id
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE r.name = 'SUPER_ADMIN'
       AND u.status = 'ACTIVE'
     ORDER BY u.id
     FOR UPDATE OF u`,
  );

  return result.rowCount ?? 0;
}

async function getManagedUser(
  client: PoolClient,
  userId: string,
): Promise<{ id: string; role: string; status: string }> {
  const result = await client.query(
    `SELECT u.id, r.name AS role, u.status
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = $1
     FOR UPDATE OF u`,
    [userId],
  );

  if (result.rowCount !== 1) {
    throw new Error('User not found.');
  }

  return result.rows[0];
}

function preventSelfManagement(userId: string, actorUserId: string): void {
  if (userId === actorUserId) {
    throw new Error('You cannot suspend or delete your own account.');
  }
}

// ======================================================
// SUSPEND USER
// ======================================================

export async function suspendUser(
  userId: string,
  actorUserId: string,
): Promise<void> {
  preventSelfManagement(userId, actorUserId);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const activeSuperAdminCount = await lockActiveSuperAdmins(client);
    const user = await getManagedUser(client, userId);

    if (user.status === 'PENDING') {
      throw new Error('Pending users cannot be suspended.');
    }

    if (user.status === 'SUSPENDED') {
      throw new Error('This user is already suspended.');
    }

    if (
      user.role === 'SUPER_ADMIN' &&
      user.status === 'ACTIVE' &&
      activeSuperAdminCount <= 1
    ) {
      throw new Error('The last active Super Admin cannot be suspended.');
    }

    await client.query(
      `UPDATE users
       SET status = 'SUSPENDED',
           updated_at = NOW()
       WHERE id = $1`,
      [userId],
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// REACTIVATE USER
// ======================================================

export async function reactivateUser(
  userId: string,
  _actorUserId: string,
): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await getManagedUser(client, userId);

    const result = await client.query(
      `UPDATE users
       SET status = 'ACTIVE',
           updated_at = NOW()
       WHERE id = $1
         AND status IN ('SUSPENDED', 'INACTIVE')
       RETURNING id`,
      [userId],
    );

    if (result.rowCount !== 1) {
      throw new Error('Only suspended or inactive users can be reactivated.');
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// DELETE USER
// ======================================================

export async function deleteUser(
  userId: string,
  actorUserId: string,
): Promise<void> {
  preventSelfManagement(userId, actorUserId);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const activeSuperAdminCount = await lockActiveSuperAdmins(client);
    const user = await getManagedUser(client, userId);

    if (
      user.role === 'SUPER_ADMIN' &&
      user.status === 'ACTIVE' &&
      activeSuperAdminCount <= 1
    ) {
      throw new Error('The last active Super Admin cannot be deleted.');
    }

    // Preserve hymn authorship, deletion history,
    // translation history, and invitation records.
    const historyResult = await client.query(
      `SELECT EXISTS (
         SELECT 1 FROM hymns
         WHERE created_by = $1 OR deleted_by = $1

         UNION ALL

         SELECT 1 FROM hymn_translations
         WHERE created_by = $1 OR reviewed_by = $1

         UNION ALL

         SELECT 1 FROM hymn_translation_revisions
         WHERE created_by = $1 OR reviewed_by = $1

         UNION ALL

         SELECT 1 FROM admin_invitations
         WHERE accepted_user_id = $1
            OR invited_by_user_id = $1
       ) AS has_history`,
      [userId],
    );

    if (historyResult.rows[0].has_history) {
      throw new Error(
        'This account has protected historical records and cannot be deleted. Suspend the account instead.',
      );
    }

    await client.query(
      `DELETE FROM users
       WHERE id = $1`,
      [userId],
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
