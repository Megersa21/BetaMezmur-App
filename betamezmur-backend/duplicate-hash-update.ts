import { pool } from './src/config/database.js';
import { generateLyricsHash } from './src/utils/lyrics.util.js';

async function main() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `SELECT id, lyrics
       FROM hymn_translation_revisions
       ORDER BY id
       FOR UPDATE;`,
    );

    console.log('REVISIONS FOUND:', result.rows.length);

    let updated = 0;

    for (const row of result.rows) {
      const newHash = generateLyricsHash(row.lyrics);

      await client.query(
        `UPDATE hymn_translation_revisions
         SET lyrics_hash = $1
         WHERE id = $2;`,
        [newHash, row.id],
      );

      updated++;
    }

    const verification = await client.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (
                WHERE lyrics_hash IS NULL OR lyrics_hash = ''
              )::int AS missing_hashes
       FROM hymn_translation_revisions;`,
    );

    if (updated !== result.rows.length) {
      throw new Error('Not all revision hashes were updated.');
    }

    if (verification.rows[0].missing_hashes !== 0) {
      throw new Error('Some revisions have missing hashes.');
    }

    await client.query('COMMIT');

    console.log('\nHASH UPDATE SUCCESSFUL');
    console.log('UPDATED REVISIONS:', updated);
    console.log('TOTAL REVISIONS:', verification.rows[0].total);
    console.log('MISSING HASHES:', verification.rows[0].missing_hashes);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\nUPDATE FAILED — ALL CHANGES ROLLED BACK.');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(console.error);
