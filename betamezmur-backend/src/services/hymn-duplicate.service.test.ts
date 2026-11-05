import { randomUUID } from 'node:crypto';

import { testPool } from '../config/testDatabase.js';
import { generateLyricsHash } from '../utils/lyrics.util.js';
import { checkDuplicateLyrics } from './hymn-duplicate.service.js';

function assertTest(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`FAIL: ${message}`);
  }

  console.log(`PASS: ${message}`);
}

async function runDuplicateDetectionTests(): Promise<void> {
  const client = await testPool.connect();

  try {
    console.log('\nStarting duplicate detection tests...\n');

    await client.query('BEGIN');

    // 1. Create a temporary test user.
    const email = `duplicate-test-${randomUUID()}@example.invalid`;

    const userResult = await client.query<{ id: string }>(
      `
        INSERT INTO users (
          full_name,
          email,
          password_hash,
          role_id
        )
        VALUES (
          'Duplicate Test User',
          $1,
          'temporary-test-hash',
          (SELECT id FROM roles WHERE name = 'ORDINARY_USER')
        )
        RETURNING id;
      `,
      [email],
    );

    const userId = userResult.rows[0].id;

    // 2. Create a temporary hymn.
    const hymnResult = await client.query<{ id: string }>(
      `
        INSERT INTO hymns (created_by)
        VALUES ($1)
        RETURNING id;
      `,
      [userId],
    );

    const hymnId = hymnResult.rows[0].id;

    // 3. Prepare test lyrics and their SHA-256 hash.
    const originalLyrics = 'Test hymn lyrics for duplicate detection.';

    const originalHash = generateLyricsHash(originalLyrics);

    // 4. Create a translation in Amharic.
    const translationResult = await client.query<{ id: string }>(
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
        VALUES (
          $1,
          1,
          'Duplicate Test Hymn',
          $2,
          $3,
          'DRAFT',
          $4
        )
        RETURNING id;
      `,
      [hymnId, originalLyrics, originalHash, userId],
    );

    const translationId = translationResult.rows[0].id;

    // 5. Create the first active revision.
    const revisionResult = await client.query<{ id: string }>(
      `
        INSERT INTO hymn_translation_revisions (
          translation_id,
          language_id,
          revision_number,
          title,
          lyrics,
          lyrics_hash,
          status,
          is_current_submission,
          is_published,
          created_by
        )
        VALUES (
          $1,
          1,
          1,
          'Duplicate Test Hymn',
          $2,
          $3,
          'DRAFT',
          TRUE,
          FALSE,
          $4
        )
        RETURNING id;
      `,
      [translationId, originalLyrics, originalHash, userId],
    );

    const revisionId = revisionResult.rows[0].id;

    // 6. Connect the parent translation to its current revision.
    await client.query(
      `
        UPDATE hymn_translations
        SET current_revision_id = $1
        WHERE id = $2;
      `,
      [revisionId, translationId],
    );

    // TEST 1: Identical active lyrics in the same language.
    const sameLanguageResult = await checkDuplicateLyrics(
      1,
      originalLyrics,
      client,
    );

    assertTest(
      sameLanguageResult.isDuplicate,
      'Identical active lyrics in the same language are detected.',
    );

    // TEST 2: Different lyrics in the same language.
    const differentLyricsResult = await checkDuplicateLyrics(
      1,
      'A completely different hymn.',
      client,
    );

    assertTest(
      !differentLyricsResult.isDuplicate,
      'Different lyrics in the same language are allowed.',
    );

    // TEST 3: Identical lyrics in a different language.
    const anotherLanguageResult = await checkDuplicateLyrics(
      2,
      originalLyrics,
      client,
    );

    assertTest(
      !anotherLanguageResult.isDuplicate,
      'Identical lyrics in a different language are allowed.',
    );

    // TEST 4: Rejected historical revisions do not block reuse.
    const rejectedLyrics = 'Previously rejected test lyrics.';
    const rejectedHash = generateLyricsHash(rejectedLyrics);

    await client.query(
      `
        INSERT INTO hymn_translation_revisions (
          translation_id,
          language_id,
          revision_number,
          title,
          lyrics,
          lyrics_hash,
          status,
          is_current_submission,
          is_published,
          created_by,
          reviewed_by,
          reviewed_at,
          review_notes
        )
        VALUES (
          $1,
          1,
          2,
          'Rejected Test Revision',
          $2,
          $3,
          'REJECTED',
          FALSE,
          FALSE,
          $4,
          $4,
          NOW(),
          'Temporary test rejection.'
        );
      `,
      [translationId, rejectedLyrics, rejectedHash, userId],
    );

    const rejectedResult = await checkDuplicateLyrics(
      1,
      rejectedLyrics,
      client,
    );

    assertTest(
      !rejectedResult.isDuplicate,
      'Rejected historical revisions do not block future submissions.',
    );

    console.log('\nAll duplicate detection tests passed.');
  } catch (error) {
    console.error('\nDuplicate detection tests failed:', error);
    throw error;
  } finally {
    // Roll back all temporary test records.
    try {
      await client.query('ROLLBACK');
      console.log('\nTemporary database changes rolled back.');
    } finally {
      client.release();
      await testPool.end();
    }
  }
}

runDuplicateDetectionTests().catch(() => {
  process.exitCode = 1;
});
