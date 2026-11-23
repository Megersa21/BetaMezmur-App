import { pool } from './src/config/database.js';
import { generateLyricsHash } from './src/utils/lyrics.util.js';

async function main() {
  const result = await pool.query(`
    SELECT id, translation_id, language_id, lyrics, lyrics_hash,
           is_current_submission, is_published
    FROM hymn_translation_revisions
    ORDER BY id;
  `);

  let mismatches = 0;
  const groups = new Map<string, any[]>();

  for (const row of result.rows) {
    const calculatedHash = generateLyricsHash(row.lyrics);

    if (calculatedHash !== row.lyrics_hash) {
      mismatches++;
    }

    if (row.is_current_submission || row.is_published) {
      const key = `${row.language_id}:${calculatedHash}`;

      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push({
        revisionId: row.id,
        translationId: row.translation_id,
        languageId: row.language_id,
        storedHash: row.lyrics_hash,
        calculatedHash,
      });
    }
  }

  console.log('TOTAL REVISIONS:', result.rows.length);
  console.log('HASHES NEEDING UPDATE:', mismatches);

  console.log('\n=== ACTIVE DUPLICATE GROUPS ===');

  let duplicateGroups = 0;

  for (const [key, rows] of groups) {
    const translations = new Set(rows.map(row => row.translationId));

    if (translations.size > 1) {
      duplicateGroups++;
      console.log('\nLANGUAGE/HASH:', key);
      console.table(rows);
    }
  }

  console.log('\nACTIVE DUPLICATE GROUPS:', duplicateGroups);
}

main()
  .catch(console.error)
  .finally(() => pool.end());
