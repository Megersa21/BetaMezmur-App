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
