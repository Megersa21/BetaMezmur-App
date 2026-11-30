import { pool } from '../config/database.js';

export interface ListPublishedHymnsQuery {
  page: number;
  limit: number;
}

export interface PublishedHymn {
  hymnId: string;
  translationId: string;
  languageId: string;
  revisionId: string;
  revisionNumber: number;
  title: string;
  lyrics: string;
  publishedAt: Date;
}

export interface PaginatedPublishedHymns {
  data: PublishedHymn[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export async function getPublishedHymnsByLanguage(
  languageId: string,
  query: ListPublishedHymnsQuery,
): Promise<PaginatedPublishedHymns> {
  const { page, limit } = query;
  const offset = (page - 1) * limit;

  const [hymnsResult, countResult] = await Promise.all([
    pool.query<{
      hymn_id: string;
      translation_id: string;
      language_id: string;
      revision_id: string;
      revision_number: number;
      title: string;
      lyrics: string;
      published_at: Date;
    }>(
      `SELECT
         hymn.id AS hymn_id,
         translation.id AS translation_id,
         translation.language_id,
         revision.id AS revision_id,
         revision.revision_number,
         revision.title,
         revision.lyrics,
         revision.reviewed_at AS published_at
       FROM hymns AS hymn
       INNER JOIN hymn_translations AS translation
         ON translation.hymn_id = hymn.id
       INNER JOIN hymn_translation_revisions AS revision
         ON revision.id = translation.published_revision_id
         AND revision.translation_id = translation.id
       INNER JOIN languages AS language
         ON language.id = translation.language_id
       WHERE translation.language_id = $1
         AND language.is_active = TRUE
         AND hymn.deleted_at IS NULL
         AND revision.is_published = TRUE
         AND revision.status = 'APPROVED'
       ORDER BY revision.reviewed_at DESC NULLS LAST, hymn.id DESC
       LIMIT $2 OFFSET $3`,
      [languageId, limit, offset],
    ),

    pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total
       FROM hymns AS hymn
       INNER JOIN hymn_translations AS translation
         ON translation.hymn_id = hymn.id
       INNER JOIN hymn_translation_revisions AS revision
         ON revision.id = translation.published_revision_id
         AND revision.translation_id = translation.id
       INNER JOIN languages AS language
         ON language.id = translation.language_id
       WHERE translation.language_id = $1
         AND language.is_active = TRUE
         AND hymn.deleted_at IS NULL
         AND revision.is_published = TRUE
         AND revision.status = 'APPROVED'`,
      [languageId],
    ),
  ]);

  const totalItems = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.ceil(totalItems / limit);

  const data: PublishedHymn[] = hymnsResult.rows.map((row) => ({
    hymnId: row.hymn_id,
    translationId: row.translation_id,
    languageId: row.language_id,
    revisionId: row.revision_id,
    revisionNumber: row.revision_number,
    title: row.title,
    lyrics: row.lyrics,
    publishedAt: row.published_at,
  }));

  return {
    data,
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

export async function getPublishedHymnById(
  hymnId: string,
  languageId: string,
): Promise<PublishedHymn | null> {
  const result = await pool.query<{
    hymn_id: string;
    translation_id: string;
    language_id: string;
    revision_id: string;
    revision_number: number;
    title: string;
    lyrics: string;
    published_at: Date;
  }>(
    `SELECT
       hymn.id AS hymn_id,
       translation.id AS translation_id,
       translation.language_id,
       revision.id AS revision_id,
       revision.revision_number,
       revision.title,
       revision.lyrics,
       revision.reviewed_at AS published_at
     FROM hymns AS hymn
     INNER JOIN hymn_translations AS translation
       ON translation.hymn_id = hymn.id
     INNER JOIN hymn_translation_revisions AS revision
       ON revision.id = translation.published_revision_id
       AND revision.translation_id = translation.id
     INNER JOIN languages AS language
       ON language.id = translation.language_id
     WHERE hymn.id = $1
       AND translation.language_id = $2
       AND language.is_active = TRUE
       AND hymn.deleted_at IS NULL
       AND revision.is_published = TRUE
       AND revision.status = 'APPROVED'
     LIMIT 1`,
    [hymnId, languageId],
  );

  const row = result.rows[0];

  if (!row) {
    return null;
  }

  return {
    hymnId: row.hymn_id,
    translationId: row.translation_id,
    languageId: row.language_id,
    revisionId: row.revision_id,
    revisionNumber: row.revision_number,
    title: row.title,
    lyrics: row.lyrics,
    publishedAt: row.published_at,
  };
}

export interface SearchPublishedHymnsQuery {
  q: string;
  page: number;
  limit: number;
}

export async function searchPublishedHymnsByLanguage(
  languageId: string,
  query: SearchPublishedHymnsQuery,
): Promise<PaginatedPublishedHymns> {
  const { q, page, limit } = query;
  const offset = (page - 1) * limit;
  const searchTerm = `%${q}%`;

  const [hymnsResult, countResult] = await Promise.all([
    pool.query<{
      hymn_id: string;
      translation_id: string;
      language_id: string;
      revision_id: string;
      revision_number: number;
      title: string;
      lyrics: string;
      published_at: Date;
    }>(
      `SELECT
         hymn.id AS hymn_id,
         translation.id AS translation_id,
         translation.language_id,
         revision.id AS revision_id,
         revision.revision_number,
         revision.title,
         revision.lyrics,
         revision.reviewed_at AS published_at
       FROM hymns AS hymn
       INNER JOIN hymn_translations AS translation
         ON translation.hymn_id = hymn.id
       INNER JOIN hymn_translation_revisions AS revision
         ON revision.id = translation.published_revision_id
         AND revision.translation_id = translation.id
       INNER JOIN languages AS language
         ON language.id = translation.language_id
       WHERE translation.language_id = $1
         AND language.is_active = TRUE
         AND hymn.deleted_at IS NULL
         AND revision.is_published = TRUE
         AND revision.status = 'APPROVED'
         AND (
           revision.title ILIKE $2
           OR revision.lyrics ILIKE $2
         )
       ORDER BY revision.reviewed_at DESC NULLS LAST, hymn.id DESC
       LIMIT $3 OFFSET $4`,
      [languageId, searchTerm, limit, offset],
    ),

    pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total
       FROM hymns AS hymn
       INNER JOIN hymn_translations AS translation
         ON translation.hymn_id = hymn.id
       INNER JOIN hymn_translation_revisions AS revision
         ON revision.id = translation.published_revision_id
         AND revision.translation_id = translation.id
       INNER JOIN languages AS language
         ON language.id = translation.language_id
       WHERE translation.language_id = $1
         AND language.is_active = TRUE
         AND hymn.deleted_at IS NULL
         AND revision.is_published = TRUE
         AND revision.status = 'APPROVED'
         AND (
           revision.title ILIKE $2
           OR revision.lyrics ILIKE $2
         )`,
      [languageId, searchTerm],
    ),
  ]);

  const totalItems = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.ceil(totalItems / limit);

  const data: PublishedHymn[] = hymnsResult.rows.map((row) => ({
    hymnId: row.hymn_id,
    translationId: row.translation_id,
    languageId: row.language_id,
    revisionId: row.revision_id,
    revisionNumber: row.revision_number,
    title: row.title,
    lyrics: row.lyrics,
    publishedAt: row.published_at,
  }));

  return {
    data,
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

export async function getPublishedHymnsByCategoryAndLanguage(
  categoryId: string,
  languageId: string,
  query: ListPublishedHymnsQuery,
): Promise<PaginatedPublishedHymns> {
  const { page, limit } = query;
  const offset = (page - 1) * limit;

  const publishedConditions = `
    FROM hymns AS hymn
    INNER JOIN hymn_translations AS translation
      ON translation.hymn_id = hymn.id
    INNER JOIN hymn_translation_revisions AS revision
      ON revision.id = translation.published_revision_id
      AND revision.translation_id = translation.id
    INNER JOIN languages AS language
      ON language.id = translation.language_id
    INNER JOIN hymn_categories AS hymn_category
      ON hymn_category.hymn_id = hymn.id
    INNER JOIN categories AS category
      ON category.id = hymn_category.category_id
    WHERE category.id = $1
      AND category.is_active = TRUE
      AND translation.language_id = $2
      AND language.is_active = TRUE
      AND hymn.deleted_at IS NULL
      AND revision.is_published = TRUE
      AND revision.status = 'APPROVED'
  `;

  const [hymnsResult, countResult] = await Promise.all([
    pool.query<{
      hymn_id: string;
      translation_id: string;
      language_id: string;
      revision_id: string;
      revision_number: number;
      title: string;
      lyrics: string;
      published_at: Date;
    }>(
      `SELECT
         hymn.id AS hymn_id,
         translation.id AS translation_id,
         translation.language_id,
         revision.id AS revision_id,
         revision.revision_number,
         revision.title,
         revision.lyrics,
         revision.reviewed_at AS published_at
       ${publishedConditions}
       ORDER BY revision.reviewed_at DESC NULLS LAST, hymn.id DESC
       LIMIT $3 OFFSET $4`,
      [categoryId, languageId, limit, offset],
    ),

    pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total
       ${publishedConditions}`,
      [categoryId, languageId],
    ),
  ]);

  const totalItems = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.ceil(totalItems / limit);

  const data: PublishedHymn[] = hymnsResult.rows.map((row) => ({
    hymnId: row.hymn_id,
    translationId: row.translation_id,
    languageId: row.language_id,
    revisionId: row.revision_id,
    revisionNumber: row.revision_number,
    title: row.title,
    lyrics: row.lyrics,
    publishedAt: row.published_at,
  }));

  return {
    data,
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

export interface ListAdminHymnsQuery {
  page: number;
  limit: number;
  q?: string;
  status?: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';
  languageId?: string;
  categoryId?: string;
  archived?: boolean;
}

export interface AdminHymnCategory {
  id: string;
  slug: string;
  name: string;
}

export interface AdminHymn {
  hymnId: string;
  translationId: string;
  languageId: string;
  languageName: string;
  revisionId: string;
  revisionNumber: number;
  title: string;
  lyrics: string;
  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  publishedRevisionId: string | null;
  isPublished: boolean;
  deletedAt?: Date | null;
  deletedBy?: string | null;
  deletionReason?: string | null;
  categories: AdminHymnCategory[];
}

export interface PaginatedAdminHymns {
  data: AdminHymn[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export async function getAdminHymns(
  userId: string,
  userRole: 'SUPER_ADMIN' | 'ADMIN' | 'LANGUAGE_ADMIN' | 'MINOR_ADMIN',
  query: ListAdminHymnsQuery,
): Promise<PaginatedAdminHymns> {
  const { page, limit, q, status, languageId, categoryId } = query;
  const offset = (page - 1) * limit;

  const values: unknown[] = [userId, userRole];

  const conditions: string[] = [
    query.archived ? 'hymn.deleted_at IS NOT NULL' : 'hymn.deleted_at IS NULL',

    'language.is_active = TRUE',

    `(
      -- Super Admin and Admin have global access.
      $2 IN ('SUPER_ADMIN', 'ADMIN')

      -- Language Admin: assigned languages only.
      OR (
        $2 = 'LANGUAGE_ADMIN'
        AND EXISTS (
          SELECT 1
          FROM language_admins AS assignment
          WHERE assignment.user_id = $1
            AND assignment.language_id = translation.language_id
        )
      )

      -- Minor Admin: assigned categories within assigned languages only.
      OR (
        $2 = 'MINOR_ADMIN'
        AND EXISTS (
          SELECT 1
          FROM minor_admin_categories AS assignment
          INNER JOIN hymn_categories AS hymn_category
            ON hymn_category.category_id = assignment.category_id
            AND hymn_category.hymn_id = hymn.id
          INNER JOIN categories AS category
            ON category.id = assignment.category_id
            AND category.is_active = TRUE
          WHERE assignment.user_id = $1
            AND assignment.language_id = translation.language_id
        )
      )
    )`,
  ];

  if (languageId) {
    values.push(languageId);
    conditions.push(`translation.language_id = $${values.length}`);
  }
  if (categoryId) {
    values.push(Number(categoryId));
    conditions.push(`
      EXISTS (
        SELECT 1
        FROM hymn_categories AS category_filter
        WHERE category_filter.hymn_id = hymn.id
          AND category_filter.category_id = $${values.length}
      )
    `);
  }

  if (status) {
    values.push(status);
    conditions.push(`revision.status = $${values.length}`);
  }

  if (q) {
    values.push(`%${q}%`);
    conditions.push(
      `(revision.title ILIKE $${values.length}
        OR revision.lyrics ILIKE $${values.length})`,
    );
  }

  const whereClause = conditions.join('\n AND ');

  const baseQuery = `
    FROM hymns AS hymn
    INNER JOIN hymn_translations AS translation
      ON translation.hymn_id = hymn.id
    INNER JOIN languages AS language
      ON language.id = translation.language_id
    INNER JOIN hymn_translation_revisions AS revision
      ON revision.id = translation.current_revision_id
      AND revision.translation_id = translation.id
    WHERE ${whereClause}
  `;

  const dataValues = [...values, limit, offset];
  const limitPosition = values.length + 1;
  const offsetPosition = values.length + 2;

  const [hymnsResult, countResult] = await Promise.all([
    pool.query<{
      hymn_id: string;
      translation_id: string;
      language_id: string;
      language_name: string;
      revision_id: string;
      revision_number: number;
      title: string;
      lyrics: string;
      status: AdminHymn['status'];
      created_by: string;
      created_at: Date;
      updated_at: Date;
      published_revision_id: string | null;
      is_published: boolean;
      deleted_at?: Date | null;
      deleted_by?: string | null;
      deletion_reason?: string | null;
      categories: AdminHymnCategory[] | null;
    }>(
      `
        SELECT
          hymn.id AS hymn_id,
          translation.id AS translation_id,
          translation.language_id,
          language.name AS language_name,
          revision.id AS revision_id,
          revision.revision_number,
          revision.title,
          revision.lyrics,
                  revision.status,
          hymn.created_by AS created_by,
          hymn.created_at AS created_at,
          revision.updated_at,
          translation.published_revision_id,
          revision.is_published,
          hymn.deleted_at,
          hymn.deleted_by,
          hymn.deletion_reason,
          COALESCE(
            (
              SELECT JSONB_AGG(
                JSONB_BUILD_OBJECT(
                  'id', category.id::TEXT,
                  'slug', category.slug,
                  'name', COALESCE(
                    category_translation.name,
                    fallback_translation.name,
                    category.slug
                  )
                )
                ORDER BY category.slug
              )
              FROM hymn_categories AS hymn_category
              INNER JOIN categories AS category
                ON category.id = hymn_category.category_id
              LEFT JOIN category_translations AS category_translation
                ON category_translation.category_id = category.id
                AND category_translation.language_id = translation.language_id
              LEFT JOIN LATERAL (
                SELECT ct.name
                FROM category_translations AS ct
                WHERE ct.category_id = category.id
                ORDER BY ct.language_id
                LIMIT 1
              ) AS fallback_translation ON TRUE
              WHERE hymn_category.hymn_id = hymn.id
            ),
            '[]'::JSONB
          ) AS categories
        ${baseQuery}
        ORDER BY hymn.created_at DESC, hymn.id DESC
        LIMIT $${limitPosition}
        OFFSET $${offsetPosition}
      `,
      dataValues,
    ),

    pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total ${baseQuery}`,
      values,
    ),
  ]);

  const totalItems = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.ceil(totalItems / limit);

  return {
    data: hymnsResult.rows.map((row) => ({
      hymnId: row.hymn_id,
      translationId: row.translation_id,
      languageId: row.language_id,
      languageName: row.language_name,
      revisionId: row.revision_id,
      revisionNumber: row.revision_number,
      title: row.title,
      lyrics: row.lyrics,
      status: row.status,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      publishedRevisionId: row.published_revision_id,
      isPublished: row.is_published,
      deletedAt: row.deleted_at ?? null,
      deletedBy: row.deleted_by ?? null,
      deletionReason: row.deletion_reason ?? null,
      categories: row.categories ?? [],
    })),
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
