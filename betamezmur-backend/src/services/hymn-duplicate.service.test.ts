import { pool } from '../config/database.js';
import { checkDuplicateLyrics } from './hymn-duplicate.service.js';
import { generateLyricsHash } from '../utils/lyrics.util.js';

function assertTest(
  condition: boolean,
  successMessage: string,
  errorMessage: string,
): void {
  if (!condition) {
    throw new Error(errorMessage);
  }

  console.log(`PASS: ${successMessage}`);
}

async function testDuplicateDetection(): Promise<void> {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    console.log('Starting duplicate detection tests...\n');

    await client.query('BEGIN');
    transactionStarted = true;

    // Create a temporary user inside the transaction.
    const userResult = await client.query<{ id: string }>(
      `
        INSERT INTO users (
          full_name,
          email,
          password_hash,
          role_id
        )
        VALUES (
          'Temporary Duplicate Test User',
          'duplicate-test-' || txid_current()::text || '@example.invalid',
          'temporary-test-only',
          (SELECT id FROM roles WHERE name = 'ORDINARY_USER')
        )
        RETURNING id;
      `,
    );

    if (userResult.rowCount !== 1) {
      throw new Error('Could not create the temporary test user.');
    }

    const userId = userResult.rows[0].id;

    // Create a temporary hymn.
    const hymnResult = await client.query<{ id: string }>(
      `
        INSERT INTO hymns (created_by)
        VALUES ($1)
        RETURNING id;
      `,
      [userId],
    );

    if (hymnResult.rowCount !== 1) {
      throw new Error('Could not create the temporary test hymn.');
    }

    const hymnId = hymnResult.rows[0].id;
    const languageId = 3;
    const lyrics = 'Amazing Grace How sweet the sound';

    // Insert a temporary translation.
    await client.query(
      `
        INSERT INTO hymn_translations (
          hymn_id,
          language_id,
          title,
          lyrics,
          lyrics_hash,
          status,
          created_by
        )
        VALUES ($1, $2, $3, $4, $5, 'DRAFT', $6);
      `,
      [
        hymnId,
        languageId,
        'Temporary Duplicate Test',
        lyrics,
        generateLyricsHash(lyrics),
        userId,
      ],
    );

    // Test 1: Existing duplicate.
    const duplicateResult = await checkDuplicateLyrics(
      languageId,
      lyrics,
      client,
    );

    assertTest(
      duplicateResult.isDuplicate,
      'Existing duplicate detected.',
      'Existing duplicate was not detected.',
    );

    // Test 2: Different lyrics.
    const differentResult = await checkDuplicateLyrics(
      languageId,
      'Different hymn lyrics for testing',
      client,
    );

    assertTest(
      !differentResult.isDuplicate,
      'Different lyrics were not considered duplicates.',
      'Different lyrics were incorrectly identified as duplicates.',
    );

    // Test 3: Same lyrics in another language.
    const differentLanguageResult = await checkDuplicateLyrics(
      2,
      lyrics,
      client,
    );

    assertTest(
      !differentLanguageResult.isDuplicate,
      'Same lyrics in another language were allowed.',
      'Duplicate detection incorrectly crossed language boundaries.',
    );

    console.log('\nAll duplicate detection tests passed.');
  } catch (error) {
    console.error('\nDuplicate detection test failed:', error);
    process.exitCode = 1;
  } finally {
    try {
      if (transactionStarted) {
        await client.query('ROLLBACK');
        console.log('\nTemporary database changes rolled back.');
      }
    } finally {
      client.release();
      await pool.end();
    }
  }
}

testDuplicateDetection();
