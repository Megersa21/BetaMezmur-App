import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { pool } from '../config/database.js';
import { generateLyricsHash } from '../utils/lyrics.util.js';

export interface DuplicateLyricsResult {
  isDuplicate: boolean;
  lyricsHash: string;
}

type DatabaseClient = Pool | PoolClient;

/**
 * Checks whether identical normalized lyrics already exist
 * in the specified language.
 *
 * All translation statuses are checked:
 * DRAFT, PENDING, APPROVED, and REJECTED.
 *
 * An optional database client allows this function to participate
 * in an existing PostgreSQL transaction.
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
      FROM hymn_translations
      WHERE language_id = $1
        AND lyrics_hash = $2
      LIMIT 1;
    `,
    [languageId, lyricsHash],
  );

  return {
    isDuplicate: (result.rowCount ?? 0) > 0,
    lyricsHash,
  };
}
