import { pool } from './src/config/database.js';
import { checkDuplicateLyrics } from './src/services/hymn-duplicate.service.js';

async function main() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await client.query(
      `SELECT lyrics
       FROM hymn_translation_revisions
       WHERE id = 63;`,
    );

    if (existing.rows.length === 0) {
      throw new Error('Revision 63 was not found.');
    }

    const result = await checkDuplicateLyrics(
      1,
      existing.rows[0].lyrics,
      client,
    );

    console.log('\n=== DUPLICATE SERVICE TEST ===');
    console.log('LANGUAGE ID:', 1);
    console.log('TESTED REVISION:', 63);
    console.log('IS DUPLICATE:', result.isDuplicate);
    console.log('CALCULATED HASH:', result.lyricsHash);

    if (!result.isDuplicate) {
      throw new Error('FAILED: Existing duplicate lyrics were not detected.');
    }

    console.log('\nSUCCESS: Duplicate lyrics are correctly detected.');
    await client.query('ROLLBACK');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(console.error);
