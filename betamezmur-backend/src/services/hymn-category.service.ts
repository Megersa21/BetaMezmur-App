import { Pool, type PoolClient } from 'pg';

import { pool } from '../config/database.js';
import type { UserRole } from '../middleware/authorize.middleware.js';
import { recordContentSyncChange } from './content-sync-log.service.js';

interface CategoryManager {
  userId: string;
  role: UserRole;
}

interface HymnCategory {
  id: string;
  slug: string;
  isActive: boolean;
  translations: {
    id: string;
    languageId: string;
    languageCode: string;
    name: string;
    description: string | null;
  }[];
}

type DatabasePool = Pool;

export class HymnCategoryError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'HymnCategoryError';
  }
}

function validatePositiveId(value: string, field: string): string {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new HymnCategoryError(`${field} must be a positive integer.`, 400);
  }

  return value;
}

function validateCategoryIds(categoryIds: string[]): string[] {
  if (!Array.isArray(categoryIds) || categoryIds.length === 0) {
    throw new HymnCategoryError('At least one category ID is required.', 400);
  }

  if (categoryIds.length > 100) {
    throw new HymnCategoryError(
      'A maximum of 100 categories can be assigned at once.',
      400,
    );
  }

  const validated = categoryIds.map((id) =>
    validatePositiveId(id, 'Category ID'),
  );

  return [...new Set(validated)];
}

/**
 * Locks the hymn and verifies that the manager can manage its
 * category assignments.
 *
 * Lock order: hymn first, followed by operations on its assignments.
 */
async function lockAndAuthorizeHymn(
  client: PoolClient,
  hymnId: string,
  manager: CategoryManager,
): Promise<void> {
  const hymnResult = await client.query(
    `
      SELECT id
      FROM hymns
      WHERE id = $1
        AND deleted_at IS NULL
      FOR UPDATE
    `,
    [hymnId],
  );

  if (hymnResult.rowCount === 0) {
    throw new HymnCategoryError('Hymn not found.', 404);
  }

  if (manager.role === 'SUPER_ADMIN' || manager.role === 'ADMIN') {
    return;
  }

  if (
    manager.role !== 'LANGUAGE_ADMIN' &&
    manager.role !== 'MINOR_ADMIN'
  ) {
    throw new HymnCategoryError(
      'You are not allowed to manage hymn categories.',
      403,
    );
  }

  const accessResult = await client.query(
    `
      SELECT EXISTS (
        SELECT 1
        FROM hymn_translations ht
        INNER JOIN languages l
          ON l.id = ht.language_id
         AND l.is_active = TRUE
        WHERE ht.hymn_id = $1
          AND (
            (
              $3 = 'LANGUAGE_ADMIN'
              AND EXISTS (
                SELECT 1
                FROM language_admins la
                WHERE la.user_id = $2
                  AND la.language_id = ht.language_id
              )
            )
            OR
            (
              $3 = 'MINOR_ADMIN'
              AND EXISTS (
                SELECT 1
                FROM minor_admins ma
                WHERE ma.user_id = $2
                  AND ma.language_id = ht.language_id
              )
            )
          )
      ) AS has_access
    `,
    [hymnId, manager.userId, manager.role],
  );

  if (!accessResult.rows[0]?.has_access) {
    throw new HymnCategoryError(
      'You do not have access to the language assigned to this hymn.',
      403,
    );
  }
}

async function authorizeCategoryAssignments(
  client: PoolClient,
  hymnId: string,
  categoryIds: string[],
  manager: CategoryManager,
): Promise<void> {
  if (manager.role === 'SUPER_ADMIN' || manager.role === 'ADMIN') {
    return;
  }

  const result = await client.query<{ authorized_count: string }>(
    `
      SELECT COUNT(DISTINCT requested.category_id)::TEXT
        AS authorized_count
      FROM UNNEST($3::BIGINT[]) AS requested(category_id)
      WHERE EXISTS (
        SELECT 1
        FROM hymn_translations ht
        INNER JOIN category_translations ct
          ON ct.category_id = requested.category_id
         AND ct.language_id = ht.language_id
        INNER JOIN languages l
          ON l.id = ht.language_id
         AND l.is_active = TRUE
        WHERE ht.hymn_id = $1
          AND (
            (
              $4 = 'LANGUAGE_ADMIN'
              AND EXISTS (
                SELECT 1
                FROM language_admins la
                WHERE la.user_id = $2
                  AND la.language_id = ht.language_id
              )
            )
            OR
            (
              $4 = 'MINOR_ADMIN'
              AND EXISTS (
                SELECT 1
                FROM minor_admins ma
                INNER JOIN minor_admin_categories mac
                  ON mac.user_id = ma.user_id
                 AND mac.language_id = ma.language_id
                WHERE ma.user_id = $2
                  AND ma.language_id = ht.language_id
                  AND mac.category_id = requested.category_id
              )
            )
          )
      )
    `,
    [hymnId, manager.userId, categoryIds, manager.role],
  );

  const authorizedCount = Number(result.rows[0]?.authorized_count ?? 0);

  if (authorizedCount !== categoryIds.length) {
    throw new HymnCategoryError(
      manager.role === 'MINOR_ADMIN'
        ? 'You can only assign categories explicitly assigned to your account and language.'
        : 'One or more categories are not available in your assigned language.',
      403,
    );
  }
}
/**
 * Assigns multiple categories atomically.
 *
 * Duplicate assignments are ignored.
 * Any invalid or inactive category causes the transaction to roll back.
 */
export async function assignCategoriesToHymn(
  hymnId: string,
  categoryIds: string[],
  manager: CategoryManager,
  db: DatabasePool = pool,
): Promise<string[]> {
  validatePositiveId(hymnId, 'Hymn ID');

  const uniqueCategoryIds = validateCategoryIds(categoryIds);

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    await lockAndAuthorizeHymn(client, hymnId, manager);
    await authorizeCategoryAssignments(
      client,
      hymnId,
      uniqueCategoryIds,
      manager,
    );

    const categoriesResult = await client.query(
      `
        SELECT id
        FROM categories
        WHERE id = ANY($1::BIGINT[])
          AND is_active = TRUE
      `,
      [uniqueCategoryIds],
    );

    if (categoriesResult.rowCount !== uniqueCategoryIds.length) {
      throw new HymnCategoryError(
        'One or more categories do not exist or are inactive.',
        400,
      );
    }

    const insertResult = await client.query<{ category_id: string }>(
      `
        INSERT INTO hymn_categories (hymn_id, category_id)
        SELECT $1, category_id
        FROM UNNEST($2::BIGINT[]) AS category_id
        ON CONFLICT (hymn_id, category_id) DO NOTHING
        RETURNING category_id::TEXT AS category_id
      `,
      [hymnId, uniqueCategoryIds],
    );

    if (insertResult.rowCount && insertResult.rowCount > 0) {
      await recordContentSyncChange(client, {
        entityType: 'HYMN',
        entityId: hymnId,
        operation: 'UPSERT',
      });
    }

    await client.query('COMMIT');
    transactionStarted = false;

    return uniqueCategoryIds;
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

/**
 * Removes one category assignment from a hymn.
 */
export async function removeCategoryFromHymn(
  hymnId: string,
  categoryId: string,
  manager: CategoryManager,
  db: DatabasePool = pool,
): Promise<void> {
  validatePositiveId(hymnId, 'Hymn ID');
  validatePositiveId(categoryId, 'Category ID');

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    await lockAndAuthorizeHymn(client, hymnId, manager);
    await authorizeCategoryAssignments(
      client,
      hymnId,
      [categoryId],
      manager,
    );

    const result = await client.query(
      `
        DELETE FROM hymn_categories
        WHERE hymn_id = $1
          AND category_id = $2
        RETURNING category_id
      `,
      [hymnId, categoryId],
    );

    if (result.rowCount === 0) {
      throw new HymnCategoryError(
        'This category is not assigned to the hymn.',
        404,
      );
    }

    await recordContentSyncChange(client, {
      entityType: 'HYMN',
      entityId: hymnId,
      operation: 'UPSERT',
    });

    await client.query('COMMIT');
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

/**
 * Returns all active categories assigned to a hymn,
 * including their translations, using one database query.
 */
export async function getHymnCategories(
  hymnId: string,
  db: DatabasePool = pool,
): Promise<HymnCategory[]> {
  validatePositiveId(hymnId, 'Hymn ID');

  const result = await db.query(
    `
      SELECT
        c.id::TEXT AS id,
        c.slug,
        c.is_active AS "isActive",
        COALESCE(
          JSONB_AGG(
            JSONB_BUILD_OBJECT(
              'id', ct.id::TEXT,
              'languageId', ct.language_id::TEXT,
              'languageCode', l.code,
              'name', ct.name,
              'description', ct.description
            )
            ORDER BY l.code
          ) FILTER (WHERE ct.id IS NOT NULL),
          '[]'::JSONB
        ) AS translations
      FROM hymn_categories hc
      INNER JOIN categories c
        ON c.id = hc.category_id
      LEFT JOIN category_translations ct
        ON ct.category_id = c.id
      LEFT JOIN languages l
        ON l.id = ct.language_id
      WHERE hc.hymn_id = $1
        AND c.is_active = TRUE
      GROUP BY c.id, c.slug, c.is_active
      ORDER BY c.slug ASC
    `,
    [hymnId],
  );

  return result.rows;
}
