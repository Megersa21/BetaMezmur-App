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
 * Checks active drafts, pending submissions, and published revisions.
 * Rejected and superseded historical revisions do not block reuse.
 *
 * The database migration must be applied before using this version.
 */
export async function checkDuplicateLyrics(
  languageId: number,
  lyrics: string,
  db: DatabaseClient = pool,
): Promise<DuplicateLyricsResult> {
  if (!Number.isSafeInteger(languageId) || languageId <= 0) {
    throw new Error('A valid language ID is required.');
  }

  const lyricsHash = generateLyricsHash(lyrics);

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
      LIMIT 1;
    `,
    [languageId, lyricsHash],
  );

  return {
    isDuplicate: (result.rowCount ?? 0) > 0,
    lyricsHash,
  };
}
