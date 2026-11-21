import type { Pool, PoolClient } from 'pg';

import { pool } from '../config/database.js';

const SYNC_LOCK_CLASS = 72419;
const SYNC_LOCK_ID = 1;

const SUPPORTED_LANGUAGE_CODES = ['am', 'om'] as const;

interface SyncLanguage {
  id: string;
  code: string;
  name: string;
  nativeName: string;
}

interface SyncCursorResult {
  cursor: string;
}

interface SyncChange {
  entityType: 'HYMN' | 'CATEGORY';
  entityId: string;
  operation: 'UPSERT' | 'DELETE';
}

async function acquireSyncLock(client: PoolClient): Promise<void> {
  await client.query('SELECT pg_advisory_xact_lock($1, $2)', [
    SYNC_LOCK_CLASS,
    SYNC_LOCK_ID,
  ]);
}

async function getCurrentCursor(client: PoolClient): Promise<string> {
  const result = await client.query<SyncCursorResult>(
    `
      SELECT COALESCE(MAX(id), 0)::TEXT AS cursor
      FROM content_sync_changes
    `,
  );

  return result.rows[0]?.cursor ?? '0';
}

async function getSupportedLanguages(
  client: PoolClient,
): Promise<SyncLanguage[]> {
  const result = await client.query<SyncLanguage>(
    `
      SELECT
        id::TEXT AS id,
        code,
        name,
        native_name AS "nativeName"
      FROM languages
      WHERE code = ANY($1::VARCHAR[])
        AND is_active = TRUE
      ORDER BY code
    `,
    [SUPPORTED_LANGUAGE_CODES],
  );

  return result.rows;
}

/**
 * Returns the complete published content snapshot.
 *
 * Only active Amharic and Afaan Oromoo languages,
 * active categories, and approved published hymn revisions
 * are included.
 */
export async function getContentSnapshot(db: Pool = pool) {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Prevent content changes while the snapshot and cursor are captured.
    await acquireSyncLock(client);

    const languages = await getSupportedLanguages(client);

    const categoriesResult = await client.query(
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
            ) FILTER (
              WHERE ct.id IS NOT NULL
                AND l.code = ANY($1::VARCHAR[])
                AND l.is_active = TRUE
            ),
            '[]'::JSONB
          ) AS translations
        FROM categories c
        LEFT JOIN category_translations ct
          ON ct.category_id = c.id
        LEFT JOIN languages l
          ON l.id = ct.language_id
        WHERE c.is_active = TRUE
        GROUP BY c.id, c.slug, c.is_active
        ORDER BY c.slug
      `,
      [SUPPORTED_LANGUAGE_CODES],
    );

    const hymnsResult = await client.query(
      `
        SELECT
          h.id::TEXT AS "hymnId",
          ht.language_id::TEXT AS "languageId",
          l.code AS "languageCode",
          ht.id::TEXT AS "translationId",
          revision.id::TEXT AS "revisionId",
          revision.revision_number AS "revisionNumber",
          revision.title,
          revision.lyrics,
          revision.reviewed_at AS "publishedAt"
        FROM hymns h
        INNER JOIN hymn_translations ht
          ON ht.hymn_id = h.id
        INNER JOIN languages l
          ON l.id = ht.language_id
        INNER JOIN hymn_translation_revisions revision
          ON revision.id = ht.published_revision_id
        WHERE h.deleted_at IS NULL
          AND ht.language_id IN (
            SELECT id
            FROM languages
            WHERE code = ANY($1::VARCHAR[])
              AND is_active = TRUE
          )
          AND revision.status = 'APPROVED'
          AND revision.is_published = TRUE
        ORDER BY h.id, l.code
      `,
      [SUPPORTED_LANGUAGE_CODES],
    );

    const relationshipsResult = await client.query(
      `
        SELECT
          hc.hymn_id::TEXT AS "hymnId",
          hc.category_id::TEXT AS "categoryId"
        FROM hymn_categories hc
        INNER JOIN hymns h
          ON h.id = hc.hymn_id
        INNER JOIN categories c
          ON c.id = hc.category_id
        WHERE h.deleted_at IS NULL
          AND c.is_active = TRUE
        ORDER BY hc.hymn_id, hc.category_id
      `,
    );

    const cursor = await getCurrentCursor(client);

    await client.query('COMMIT');

    return {
      success: true,
      type: 'snapshot',
      cursor,
      languages,
      categories: categoriesResult.rows,
      hymns: hymnsResult.rows,
      relationships: relationshipsResult.rows,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Returns content changes after the supplied cursor.
 *
 * The advisory lock ensures that no synchronization writer can
 * commit a lower change ID after this request captures its cursor.
 *
 * Only the latest operation for each entity within the requested
 * cursor window is returned. This prevents an older DELETE from
 * overriding a later UPSERT or restoration.
 */
export async function getContentChanges(cursorInput: string, db: Pool = pool) {
  if (!/^(0|[1-9]\d*)$/.test(cursorInput)) {
    throw new Error('A valid synchronization cursor is required.');
  }

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Use the same lock as all content-change writers.
    await acquireSyncLock(client);

    const languages = await getSupportedLanguages(client);
    const languageIds = languages.map((language) => language.id);

    // Capture the upper boundary while writers are locked.
    const currentCursor = await getCurrentCursor(client);

    if (BigInt(cursorInput) > BigInt(currentCursor)) {
      throw new Error('The synchronization cursor is ahead of the server.');
    }

    // Select the latest operation for each entity in this cursor window.
    const changesResult = await client.query<SyncChange>(
      `
        SELECT DISTINCT ON (entity_type, entity_id)
          entity_type AS "entityType",
          entity_id::TEXT AS "entityId",
          operation
        FROM content_sync_changes
        WHERE id > $1::BIGINT
          AND id <= $2::BIGINT
          AND (
            language_id IS NULL
            OR language_id = ANY($3::BIGINT[])
          )
        ORDER BY entity_type, entity_id, id DESC
      `,
      [cursorInput, currentCursor, languageIds],
    );

    const hymnChanges = changesResult.rows.filter(
      (change) => change.entityType === 'HYMN',
    );

    const categoryChanges = changesResult.rows.filter(
      (change) => change.entityType === 'CATEGORY',
    );

    // Only latest UPSERT operations require current hymn content.
    const changedHymnIds = hymnChanges
      .filter((change) => change.operation === 'UPSERT')
      .map((change) => change.entityId);

    // DELETE operations remain available even after the hymn row is gone.
    const deletedHymnIds = hymnChanges
      .filter((change) => change.operation === 'DELETE')
      .map((change) => change.entityId);

    const changedCategoryIds = categoryChanges
      .filter((change) => change.operation === 'UPSERT')
      .map((change) => change.entityId);

    let hymns: Record<string, unknown>[] = [];
    let relationships: Record<string, unknown>[] = [];

    if (changedHymnIds.length > 0) {
      const hymnsResult = await client.query(
        `
          SELECT
            h.id::TEXT AS "hymnId",
            ht.language_id::TEXT AS "languageId",
            l.code AS "languageCode",
            ht.id::TEXT AS "translationId",
            revision.id::TEXT AS "revisionId",
            revision.revision_number AS "revisionNumber",
            revision.title,
            revision.lyrics,
            revision.reviewed_at AS "publishedAt"
          FROM hymns h
          INNER JOIN hymn_translations ht
            ON ht.hymn_id = h.id
          INNER JOIN languages l
            ON l.id = ht.language_id
          INNER JOIN hymn_translation_revisions revision
            ON revision.id = ht.published_revision_id
          WHERE h.id = ANY($1::BIGINT[])
            AND h.deleted_at IS NULL
            AND ht.language_id = ANY($2::BIGINT[])
            AND l.is_active = TRUE
            AND revision.status = 'APPROVED'
            AND revision.is_published = TRUE
          ORDER BY h.id, l.code
        `,
        [changedHymnIds, languageIds],
      );

      hymns = hymnsResult.rows;

      const relationshipsResult = await client.query(
        `
          SELECT
            hc.hymn_id::TEXT AS "hymnId",
            hc.category_id::TEXT AS "categoryId"
          FROM hymn_categories hc
          INNER JOIN hymns h
            ON h.id = hc.hymn_id
          INNER JOIN categories c
            ON c.id = hc.category_id
          WHERE hc.hymn_id = ANY($1::BIGINT[])
            AND h.deleted_at IS NULL
            AND c.is_active = TRUE
          ORDER BY hc.hymn_id, hc.category_id
        `,
        [changedHymnIds],
      );

      relationships = relationshipsResult.rows;
    }

    let categories: Record<string, unknown>[] = [];

    if (changedCategoryIds.length > 0) {
      const categoriesResult = await client.query(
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
              ) FILTER (
                WHERE ct.id IS NOT NULL
                  AND l.code = ANY($2::VARCHAR[])
                  AND l.is_active = TRUE
              ),
              '[]'::JSONB
            ) AS translations
          FROM categories c
          LEFT JOIN category_translations ct
            ON ct.category_id = c.id
          LEFT JOIN languages l
            ON l.id = ct.language_id
          WHERE c.id = ANY($1::BIGINT[])
          GROUP BY c.id, c.slug, c.is_active
          ORDER BY c.slug
        `,
        [changedCategoryIds, SUPPORTED_LANGUAGE_CODES],
      );

      categories = categoriesResult.rows;
    }

    await client.query('COMMIT');

    return {
      success: true,
      type: 'changes',
      previousCursor: cursorInput,
      cursor: currentCursor,
      languages,
      hymns,
      deletedHymnIds,
      categories,
      relationships,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
