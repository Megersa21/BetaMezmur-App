import { pool } from './src/config/database.js';
import { generateLyricsHash } from './src/utils/lyrics.util.js';

async function main() {
  try {
    const result = await pool.query(
      `SELECT
          ht.id AS translation_id,
          ht.hymn_id,
          ht.language_id,
          l.code AS language_code,
          ht.title,
          ht.lyrics,
          ht.lyrics_hash,
          ht.status,
          htr.id AS revision_id,
          htr.lyrics_hash AS revision_hash,
          htr.status AS revision_status,
          htr.is_current_submission,
          htr.is_published
       FROM hymn_translations ht
       LEFT JOIN languages l ON l.id = ht.language_id
       LEFT JOIN hymn_translation_revisions htr
         ON htr.translation_id = ht.id
       WHERE ht.title = $1
       ORDER BY ht.id, htr.id`,
      ['አክሊለ ጽጌ'],
    );

    console.log('\n--- ALL DATABASE RECORDS FOR THIS TITLE ---');

    console.table(
      result.rows.map(row => ({
        translationId: row.translation_id,
        hymnId: row.hymn_id,
        languageId: row.language_id,
        languageCode: row.language_code,
        title: row.title,
        calculatedLyricsHash: generateLyricsHash(row.lyrics),
        storedTranslationHash: row.lyrics_hash,
        revisionId: row.revision_id,
        revisionHash: row.revision_hash,
        revisionStatus: row.revision_status,
        currentSubmission: row.is_current_submission,
        published: row.is_published,
      })),
    );
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
