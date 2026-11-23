import { pool } from './src/config/database.js';
import { normalizeLyrics, generateLyricsHash } from './src/utils/lyrics.util.js';

async function main() {
  const result = await pool.query(
    `SELECT id, translation_id, lyrics, lyrics_hash
     FROM hymn_translation_revisions
     WHERE id IN (63, 64)
     ORDER BY id;`
  );

  for (const row of result.rows) {
    const normalized = normalizeLyrics(row.lyrics);

    console.log('\nREVISION:', row.id);
    console.log('TRANSLATION:', row.translation_id);
    console.log('STORED HASH:', row.lyrics_hash);
    console.log('CALCULATED HASH:', generateLyricsHash(row.lyrics));
    console.log('NORMALIZED LENGTH:', normalized.length);
    console.log('NORMALIZED LYRICS:', JSON.stringify(normalized));
  }

  if (result.rows.length === 2) {
    const first = normalizeLyrics(result.rows[0].lyrics);
    const second = normalizeLyrics(result.rows[1].lyrics);

    console.log('\n=== COMPARISON ===');
    console.log('ARE NORMALIZED LYRICS IDENTICAL:', first === second);

    let difference = 0;
    while (
      difference < first.length &&
      difference < second.length &&
      first[difference] === second[difference]
    ) {
      difference++;
    }

    console.log('FIRST DIFFERENCE POSITION:', difference);
    console.log('REVISION 63 AROUND DIFFERENCE:', JSON.stringify(first.slice(Math.max(0, difference - 50), difference + 100)));
    console.log('REVISION 64 AROUND DIFFERENCE:', JSON.stringify(second.slice(Math.max(0, difference - 50), difference + 100)));
  }
}

main()
  .catch(console.error)
  .finally(() => pool.end());
