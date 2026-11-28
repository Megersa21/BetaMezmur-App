import { pool } from '../config/database.js';

import type { PoolClient } from 'pg';
import { recordContentSyncChange } from './content-sync-log.service.js';

import type {
  ListCategoriesQuery,
  CreateCategoryInput,
  UpdateCategoryInput,
  CreateCategoryTranslationInput,
  UpdateCategoryTranslationInput,
} from '../validators/category.validator.js';

// ======================================================
// INTERFACES
// ======================================================

export interface CategoryTranslation {
  id: string;
  languageId: string;
  name: string;
  description: string | null;
}

export interface Category {
  id: string;
  slug: string;
  isActive: boolean;
  translations: CategoryTranslation[];
}

export interface PaginatedCategories {
  data: Category[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface CategoryRow {
  id: string;
  slug: string;
  is_active: boolean;
  translations: CategoryTranslation[] | null;
}

interface CategoryCountRow {
  total: string;
}

// ======================================================
// SERVICE ERROR
// ======================================================

export class CategoryServiceError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'CategoryServiceError';
    this.statusCode = statusCode;
  }
}

// ======================================================
// HELPERS
// ======================================================

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    slug: row.slug,
    isActive: row.is_active,
    translations: row.translations ?? [],
  };
}

const categorySelect = `
  SELECT
    c.id,
    c.slug,
    c.is_active,
    COALESCE(
      JSONB_AGG(
        JSONB_BUILD_OBJECT(
          'id', ct.id::TEXT,
          'languageId', ct.language_id::TEXT,
          'name', ct.name,
          'description', ct.description
        )
        ORDER BY ct.language_id
      ) FILTER (WHERE ct.id IS NOT NULL),
      '[]'::JSONB
    ) AS translations
  FROM categories c
  LEFT JOIN category_translations ct
    ON ct.category_id = c.id
`;

// ======================================================
// LIST CATEGORIES
// ======================================================

export async function getCategories(
  query: ListCategoriesQuery,
  includeInactive = false,
): Promise<PaginatedCategories> {
  const { page, limit, languageId } = query;
  const offset = (page - 1) * limit;

  const activeCondition = includeInactive ? '' : 'AND c.is_active = TRUE';

  const languageCondition = languageId
    ? `AND EXISTS (
         SELECT 1
         FROM category_translations filter_ct
         WHERE filter_ct.category_id = c.id
           AND filter_ct.language_id = $3::BIGINT
       )`
    : '';

  const translationJoinCondition = languageId
    ? 'AND ct.language_id = $3::BIGINT'
    : '';

  const values = languageId ? [limit, offset, languageId] : [limit, offset];

  const countLanguageCondition = languageId
    ? `AND EXISTS (
         SELECT 1
         FROM category_translations filter_ct
         WHERE filter_ct.category_id = c.id
           AND filter_ct.language_id = $1::BIGINT
       )`
    : '';

  const countValues = languageId ? [languageId] : [];

  const [categoriesResult, countResult] = await Promise.all([
    pool.query<CategoryRow>(
      `${categorySelect}
       WHERE 1 = 1
       ${activeCondition}
       ${languageCondition}
       ${translationJoinCondition}
       GROUP BY c.id
       ORDER BY c.slug ASC, c.id ASC
       LIMIT $1 OFFSET $2`,
      values,
    ),

    pool.query<CategoryCountRow>(
      `SELECT COUNT(*) AS total
       FROM categories c
       WHERE 1 = 1
       ${activeCondition}
       ${countLanguageCondition}`,
      countValues,
    ),
  ]);

  const totalItems = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.ceil(totalItems / limit);

  return {
    data: categoriesResult.rows.map(mapCategory),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0,
    },
  };
}

export async function getAssignedCategories(
  userId: string,
  role: 'LANGUAGE_ADMIN' | 'MINOR_ADMIN',
  query: ListCategoriesQuery,
): Promise<PaginatedCategories> {
  const { page, limit } = query;
  const offset = (page - 1) * limit;

  const eligibilityCondition =
    role === 'LANGUAGE_ADMIN'
      ? `EXISTS (
          SELECT 1
          FROM language_admins assignment
          JOIN category_translations assigned_translation
            ON assigned_translation.language_id = assignment.language_id
          WHERE assignment.user_id = $1
            AND assigned_translation.category_id = c.id
        )`
      : `EXISTS (
          SELECT 1
          FROM minor_admin_categories assignment
          WHERE assignment.user_id = $1
            AND assignment.category_id = c.id
        )`;

  const translationCondition =
    role === 'LANGUAGE_ADMIN'
      ? `ct.language_id IN (
          SELECT language_id
          FROM language_admins
          WHERE user_id = $1
        )`
      : `EXISTS (
          SELECT 1
          FROM minor_admin_categories assignment
          WHERE assignment.user_id = $1
            AND assignment.category_id = c.id
            AND assignment.language_id = ct.language_id
        )`;

  const [categoriesResult, countResult] = await Promise.all([
    pool.query<CategoryRow>(
      `SELECT
         c.id,
         c.slug,
         c.is_active,
         COALESCE(
           JSONB_AGG(
             JSONB_BUILD_OBJECT(
               'id', ct.id::TEXT,
               'languageId', ct.language_id::TEXT,
               'name', ct.name,
               'description', ct.description
             )
             ORDER BY ct.language_id
           ) FILTER (WHERE ct.id IS NOT NULL),
           '[]'::JSONB
         ) AS translations
       FROM categories c
       LEFT JOIN category_translations ct
         ON ct.category_id = c.id
        AND ${translationCondition}
       WHERE c.is_active = TRUE
         AND ${eligibilityCondition}
       GROUP BY c.id
       ORDER BY c.slug ASC, c.id ASC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset],
    ),

    pool.query<CategoryCountRow>(
      `SELECT COUNT(*) AS total
       FROM categories c
       WHERE c.is_active = TRUE
         AND ${eligibilityCondition}`,
      [userId],
    ),
  ]);

  const totalItems = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.ceil(totalItems / limit);

  return {
    data: categoriesResult.rows.map(mapCategory),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0,
    },
  };
}

// ======================================================
// GET CATEGORY BY ID
// ======================================================

export async function getCategoryById(
  id: string,
  includeInactive = false,
): Promise<Category | null> {
  const activeCondition = includeInactive ? '' : 'AND c.is_active = TRUE';

  const result = await pool.query<CategoryRow>(
    `${categorySelect}
     WHERE c.id = $1
     ${activeCondition}
     GROUP BY c.id
     LIMIT 1`,
    [id],
  );

  const row = result.rows[0];

  return row ? mapCategory(row) : null;
}

// ======================================================
// GET CATEGORY BY SLUG
// ======================================================

export async function getCategoryBySlug(
  slug: string,
  includeInactive = false,
): Promise<Category | null> {
  const activeCondition = includeInactive ? '' : 'AND c.is_active = TRUE';

  const result = await pool.query<CategoryRow>(
    `${categorySelect}
     WHERE c.slug = $1
     ${activeCondition}
     GROUP BY c.id
     LIMIT 1`,
    [slug],
  );

  const row = result.rows[0];

  return row ? mapCategory(row) : null;
}

// ======================================================
// CREATE CATEGORY
// ======================================================

export async function createCategory(
  input: CreateCategoryInput,
): Promise<Category> {
  const client: PoolClient = await pool.connect();

  try {
    await client.query('BEGIN');

    const languageIds = input.translations.map(
      (translation) => translation.languageId,
    );

    const activeLanguagesResult = await client.query<{ id: string }>(
      `SELECT id
       FROM languages
       WHERE id = ANY($1::BIGINT[])
         AND is_active = TRUE`,
      [languageIds],
    );

    if (activeLanguagesResult.rows.length !== languageIds.length) {
      throw new CategoryServiceError(
        'One or more selected languages do not exist or are inactive.',
      );
    }

    const categoryResult = await client.query<{ id: string }>(
      `INSERT INTO categories (slug)
       VALUES ($1)
       RETURNING id`,
      [input.slug],
    );

    const categoryId = categoryResult.rows[0]?.id;

    if (!categoryId) {
      throw new Error('Category creation failed.');
    }

    for (const translation of input.translations) {
      await client.query(
        `INSERT INTO category_translations (
           category_id,
           language_id,
           name,
           description
         )
         VALUES ($1, $2, $3, $4)`,
        [
          categoryId,
          translation.languageId,
          translation.name,
          translation.description ?? null,
        ],
      );
    }

    await recordContentSyncChange(client, {
      entityType: 'CATEGORY',
      entityId: categoryId,
      operation: 'UPSERT',
    });

    await client.query('COMMIT');

    const category = await getCategoryById(categoryId, true);
    if (!category) {
      throw new Error('Created category could not be retrieved.');
    }

    return category;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// UPDATE CATEGORY
// ======================================================

export async function updateCategoryById(
  id: string,
  input: UpdateCategoryInput,
): Promise<Category | null> {
  const client: PoolClient = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const result = await client.query<{ id: string }>(
      `UPDATE categories
       SET
         slug = COALESCE($2, slug),
         is_active = COALESCE($3, is_active),
         updated_at = NOW()
       WHERE id = $1
       RETURNING id`,
      [id, input.slug ?? null, input.isActive ?? null],
    );

    const row = result.rows[0];

    if (!row) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return null;
    }

    await recordContentSyncChange(client, {
      entityType: 'CATEGORY',
      entityId: row.id,
      operation: 'UPSERT',
    });

    await client.query('COMMIT');
    transactionStarted = false;

    return getCategoryById(row.id, true);
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// ADD CATEGORY TRANSLATION
// ======================================================

export async function addCategoryTranslation(
  categoryId: string,
  input: CreateCategoryTranslationInput,
): Promise<Category | null> {
  const client: PoolClient = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const categoryResult = await client.query(
      `SELECT id
       FROM categories
       WHERE id = $1
       FOR UPDATE`,
      [categoryId],
    );

    if (!categoryResult.rows[0]) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return null;
    }

    const languageResult = await client.query(
      `SELECT id
       FROM languages
       WHERE id = $1
         AND is_active = TRUE`,
      [input.languageId],
    );

    if (!languageResult.rows[0]) {
      throw new CategoryServiceError(
        'The selected language does not exist or is inactive.',
      );
    }

    await client.query(
      `INSERT INTO category_translations (
         category_id,
         language_id,
         name,
         description
       )
       VALUES ($1, $2, $3, $4)`,
      [categoryId, input.languageId, input.name, input.description ?? null],
    );

    await recordContentSyncChange(client, {
      entityType: 'CATEGORY',
      entityId: categoryId,
      operation: 'UPSERT',
    });

    await client.query('COMMIT');
    transactionStarted = false;

    return getCategoryById(categoryId, true);
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// UPDATE CATEGORY TRANSLATION
// ======================================================

export async function updateCategoryTranslation(
  categoryId: string,
  languageId: string,
  input: UpdateCategoryTranslationInput,
): Promise<Category | null> {
  const client: PoolClient = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const categoryResult = await client.query(
      `SELECT id
       FROM categories
       WHERE id = $1
       FOR UPDATE`,
      [categoryId],
    );

    if (!categoryResult.rows[0]) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return null;
    }

    const result = await client.query<{ id: string }>(
      `UPDATE category_translations
       SET
         name = COALESCE($3, name),
         description = CASE
           WHEN $4::BOOLEAN THEN $5::TEXT
           ELSE description
         END,
         updated_at = NOW()
       WHERE category_id = $1
         AND language_id = $2
       RETURNING id`,
      [
        categoryId,
        languageId,
        input.name ?? null,
        input.description !== undefined,
        input.description ?? null,
      ],
    );

    if (!result.rows[0]) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return null;
    }

    await recordContentSyncChange(client, {
      entityType: 'CATEGORY',
      entityId: categoryId,
      operation: 'UPSERT',
    });

    await client.query('COMMIT');
    transactionStarted = false;

    return getCategoryById(categoryId, true);
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// DELETE CATEGORY
// ======================================================

export async function deleteCategoryById(id: string): Promise<boolean> {
  const client: PoolClient = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    // Lock the category before modifying it.
    const categoryResult = await client.query<{ id: string }>(
      `SELECT id
       FROM categories
       WHERE id = $1
       FOR UPDATE`,
      [id],
    );

    if (!categoryResult.rows[0]) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return false;
    }

    // Remove category assignments, preserving all hymns and lyrics.
    await client.query(
      `DELETE FROM hymn_categories
       WHERE category_id = $1`,
      [id],
    );

    // Delete the category. Its translations are removed by ON DELETE CASCADE.
    await client.query(
      `DELETE FROM categories
       WHERE id = $1`,
      [id],
    );

    // Record the deletion for content synchronization.
    await recordContentSyncChange(client, {
      entityType: 'CATEGORY',
      entityId: id,
      operation: 'DELETE',
    });

    await client.query('COMMIT');
    transactionStarted = false;

    return true;
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
      transactionStarted = false;
    }

    throw error;
  } finally {
    client.release();
  }
}
