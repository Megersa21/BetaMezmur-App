import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { pool } from '../config/database.js';
import { generateLyricsHash } from '../utils/lyrics.util.js';

export interface DuplicateLyricsResult {
  isDuplicate: boolean;
  lyricsHash: string;
}

type DatabaseClient = Pool | PoolClient;

/**
 * Checks for identical lyrics in the same language.
 *
 * Active drafts, pending submissions, and published revisions
 * belonging to other translations block reuse.
 *
 * The translation currently being edited is excluded.
 *
 * Advisory transaction locks prevent concurrent submissions
 * from bypassing duplicate protection.
 */
export async function checkDuplicateLyrics(
  languageId: number,
  lyrics: string,
  db: DatabaseClient = pool,
  excludeTranslationId?: string,
): Promise<DuplicateLyricsResult> {
  if (!Number.isSafeInteger(languageId) || languageId <= 0) {
    throw new Error('A valid language ID is required.');
  }

  const lyricsHash = generateLyricsHash(lyrics);

  // Serialize duplicate checks for the same language and lyrics.
  await db.query(
    `
      SELECT pg_advisory_xact_lock(
        hashtext($1::text),
        hashtext($2::text)
      );
    `,
    [languageId, lyricsHash],
  );

  const result = await db.query<QueryResultRow>(
    `
      SELECT id
      FROM hymn_translation_revisions
      WHERE language_id = $1
        AND lyrics_hash = $2
        AND (
          is_current_submission = TRUE
          OR is_published = TRUE
        )
        AND (
          $3::text IS NULL
          OR translation_id::text <> $3::text
        )
      LIMIT 1;
    `,
    [languageId, lyricsHash, excludeTranslationId ?? null],
  );

  return {
    isDuplicate: (result.rowCount ?? 0) > 0,
    lyricsHash,
  };
}
