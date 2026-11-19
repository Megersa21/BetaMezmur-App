import { randomUUID } from 'node:crypto';

import { testPool } from '../config/testDatabase.js';

import {
  createHymnTranslation,
  createTranslationRevision,
  submitTranslationRevision,
  approveTranslationRevision,
  rejectTranslationRevision,
  getTranslationRevisionHistory,
  deleteHymn,
  restoreHymn,
} from './hymn-revision.service.js';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

async function expectError(
  operation: () => Promise<unknown>,
  expectedMessage: string,
  failureMessage: string,
): Promise<void> {
  try {
    await operation();
  } catch (error: unknown) {
    if (error instanceof Error && error.message === expectedMessage) {
      return;
    }

    throw error;
  }

  throw new Error(failureMessage);
}

async function runTests(): Promise<void> {
  const testId = randomUUID();
  const createdHymnIds: string[] = [];
  let testUserId: string | null = null;

  console.log('\nStarting hymn revision management tests...\n');

  try {
    // Create temporary test user.
    const roleResult = await testPool.query<{ id: string }>(
      'SELECT id FROM roles LIMIT 1',
    );

    assert(roleResult.rows.length > 0, 'No role exists in the database.');

    const userResult = await testPool.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, status, role_id)
       VALUES ($1, $2, $3, 'ACTIVE', $4)
       RETURNING id`,
      [
        'Hymn Revision Test User',
        `hymn-revision-${testId}@example.test`,
        `test-hash-${testId}`,
        roleResult.rows[0].id,
      ],
    );

    testUserId = userResult.rows[0].id;

    // Find active Amharic language.
    const languageResult = await testPool.query<{ id: string }>(
      `SELECT id
       FROM languages
       WHERE code = 'am'
         AND is_active = TRUE
       LIMIT 1`,
    );

    assert(
      languageResult.rows.length > 0,
      'Active Amharic language not found.',
    );

    const languageId = Number(languageResult.rows[0].id);

    // TEST 1: Create first translation.
    const first = await createHymnTranslation(
      {
        title: `Revision Test Hymn ${testId}`,
        lyrics: `First version of test lyrics ${testId}`,
        languageId,
        createdBy: testUserId,
      },
      testPool,
    );

    createdHymnIds.push(first.hymnId);

    assert(first.revisionNumber === 1, 'First revision should be 1.');
    assert(first.status === 'DRAFT', 'First revision should be DRAFT.');

    console.log('PASS: First hymn translation created.');

    // TEST 2: Create second revision.
    const second = await createTranslationRevision(
      {
        translationId: first.translationId,
        title: `Updated Test Hymn ${testId}`,
        lyrics: `Second version of test lyrics ${testId}`,
        createdBy: testUserId,
      },
      testPool,
    );

    assert(second.revisionNumber === 2, 'Second revision should be 2.');

    console.log('PASS: Second revision created.');

    // TEST 3: Submit second revision.
    await submitTranslationRevision(
      first.translationId,
      second.revisionId,
      testUserId,
      testPool,
    );

    const submitted = await testPool.query<{ status: string }>(
      `SELECT status
       FROM hymn_translation_revisions
       WHERE id = $1`,
      [second.revisionId],
    );

    assert(submitted.rows[0]?.status === 'PENDING', 'Expected PENDING.');

    console.log('PASS: Revision submitted.');

    // TEST 4: Approve second revision.
    const approvalNotes = 'Approved by automated test.';

    await approveTranslationRevision(
      first.translationId,
      second.revisionId,
      testUserId,
      approvalNotes,
      testPool,
    );

    const approved = await testPool.query<{
      status: string;
      is_current_submission: boolean;
      is_published: boolean;
      reviewed_by: string | null;
      reviewed_at: Date | null;
      review_notes: string | null;
    }>(
      `SELECT status,
              is_current_submission,
              is_published,
              reviewed_by,
              reviewed_at,
              review_notes
       FROM hymn_translation_revisions
       WHERE id = $1`,
      [second.revisionId],
    );

    assert(approved.rows[0]?.status === 'APPROVED', 'Expected APPROVED.');

    assert(
      approved.rows[0]?.is_current_submission === true,
      'Expected current revision.',
    );

    assert(
      approved.rows[0]?.is_published === true,
      'Expected published revision.',
    );

    assert(
      approved.rows[0]?.reviewed_by === testUserId,
      'Published revision reviewer was not saved.',
    );

    assert(
      approved.rows[0]?.reviewed_at !== null,
      'Published revision review date was not saved.',
    );

    assert(
      approved.rows[0]?.review_notes === approvalNotes,
      'Published revision review notes were not saved.',
    );

    console.log('PASS: Revision approved and published.');

    // TEST 5: Create and submit third revision.
    const third = await createTranslationRevision(
      {
        translationId: first.translationId,
        title: `Third Test Hymn ${testId}`,
        lyrics: `Third version of test lyrics ${testId}`,
        createdBy: testUserId,
      },
      testPool,
    );

    assert(third.revisionNumber === 3, 'Third revision should be 3.');

    await submitTranslationRevision(
      first.translationId,
      third.revisionId,
      testUserId,
      testPool,
    );

    console.log('PASS: Third revision created and submitted.');

    // TEST 6: Reject third revision.
    await rejectTranslationRevision(
      first.translationId,
      third.revisionId,
      testUserId,
      'Rejected by automated test.',
      testPool,
    );

    const rejected = await testPool.query<{
      status: string;
      is_current_submission: boolean;
      is_published: boolean;
    }>(
      `SELECT status,
              is_current_submission,
              is_published
       FROM hymn_translation_revisions
       WHERE id = $1`,
      [third.revisionId],
    );

    assert(rejected.rows[0]?.status === 'REJECTED', 'Expected REJECTED.');

    assert(
      rejected.rows[0]?.is_current_submission === false,
      'Rejected revision must not be current.',
    );

    assert(
      rejected.rows[0]?.is_published === false,
      'Rejected revision must not be published.',
    );

    console.log('PASS: Revision rejected.');

    // TEST 7: Verify previous published revision and metadata restored.
    const restored = await testPool.query<{
      title: string;
      lyrics: string;
      current_revision_id: string;
      published_revision_id: string;
      status: string;
      reviewed_by: string | null;
      reviewed_at: Date | null;
      review_notes: string | null;
    }>(
      `SELECT title,
              lyrics,
              current_revision_id,
              published_revision_id,
              status,
              reviewed_by,
              reviewed_at,
              review_notes
       FROM hymn_translations
       WHERE id = $1`,
      [first.translationId],
    );

    const restoredTranslation = restored.rows[0];

    assert(
      restoredTranslation?.status === 'APPROVED',
      'Parent translation should be APPROVED.',
    );

    assert(
      restoredTranslation?.current_revision_id === second.revisionId,
      'Current revision pointer was not restored.',
    );

    assert(
      restoredTranslation?.published_revision_id === second.revisionId,
      'Published revision pointer was not restored.',
    );

    assert(
      restoredTranslation?.title === `Updated Test Hymn ${testId}`,
      'Previous published title was not restored.',
    );

    assert(
      restoredTranslation?.lyrics === `Second version of test lyrics ${testId}`,
      'Previous published lyrics were not restored.',
    );

    assert(
      restoredTranslation?.reviewed_by === approved.rows[0]?.reviewed_by,
      'Previous published reviewer was not restored.',
    );

    assert(
      restoredTranslation?.reviewed_at?.getTime() ===
        approved.rows[0]?.reviewed_at?.getTime(),
      'Previous published review date was not restored.',
    );

    assert(
      restoredTranslation?.review_notes === approvalNotes,
      'Previous published review notes were not restored.',
    );

    console.log('PASS: Previous published revision and metadata restored.');

    // TEST 8: Delete hymn using the service.
    const deletionReason = 'Automated soft-delete test.';

    const deletion = await deleteHymn(
      {
        hymnId: first.hymnId,
        deletedBy: testUserId,
        deletionReason,
      },
      testPool,
    );

    assert(deletion.hymnId === first.hymnId, 'Deleted hymn ID does not match.');

    const deletedHymn = await testPool.query<{
      deleted_at: Date | null;
      deleted_by: string | null;
      deletion_reason: string | null;
    }>(
      `SELECT deleted_at,
              deleted_by,
              deletion_reason
       FROM hymns
       WHERE id = $1`,
      [first.hymnId],
    );

    assert(
      deletedHymn.rows[0]?.deleted_at !== null,
      'Hymn should have a deletion date.',
    );

    assert(
      deletedHymn.rows[0]?.deleted_by === testUserId,
      'Hymn deletion administrator was not saved.',
    );

    assert(
      deletedHymn.rows[0]?.deletion_reason === deletionReason,
      'Hymn deletion reason was not saved.',
    );

    console.log('PASS: Hymn soft-deleted successfully.');

    // TEST 9: Repeated deletion must be rejected.
    await expectError(
      () =>
        deleteHymn(
          {
            hymnId: first.hymnId,
            deletedBy: testUserId!,
            deletionReason,
          },
          testPool,
        ),
      'This hymn is already deleted.',
      'Repeated deletion should have been rejected.',
    );

    console.log('PASS: Repeated hymn deletion rejected.');

    // TEST 10: Deleted hymns cannot receive new revisions.
    await expectError(
      () =>
        createTranslationRevision(
          {
            translationId: first.translationId,
            title: `Deleted Hymn Revision ${testId}`,
            lyrics: `Lyrics for deleted hymn ${testId}`,
            createdBy: testUserId!,
          },
          testPool,
        ),
      'Cannot create a revision for a deleted hymn.',
      'A revision was incorrectly created for a deleted hymn.',
    );

    console.log('PASS: Deleted hymns cannot receive new revisions.');

    // TEST 11: Verify revision history while hymn is deleted.
    const history = await getTranslationRevisionHistory(
      first.translationId,
      testUserId,
      testPool,
    );

    assert(history.length === 3, 'Expected three revision history records.');

    console.log('PASS: Revision history retrieved.');

    // TEST 12: Restore the deleted hymn.
    const restoration = await restoreHymn(
      {
        hymnId: first.hymnId,
        restoredBy: testUserId,
      },
      testPool,
    );

    assert(
      restoration.restored === true,
      'Hymn should be restored successfully.',
    );

    const restoredHymn = await testPool.query<{
      deleted_at: Date | null;
      deleted_by: string | null;
      deletion_reason: string | null;
    }>(
      `SELECT deleted_at,
              deleted_by,
              deletion_reason
       FROM hymns
       WHERE id = $1`,
      [first.hymnId],
    );

    assert(
      restoredHymn.rows[0]?.deleted_at === null,
      'Restored hymn should have no deletion date.',
    );

    assert(
      restoredHymn.rows[0]?.deleted_by === null,
      'Restored hymn should have no deletion administrator.',
    );

    assert(
      restoredHymn.rows[0]?.deletion_reason === null,
      'Restored hymn should have no deletion reason.',
    );

    console.log('PASS: Hymn restored successfully.');

    // TEST 13: Restoring an active hymn must be rejected.
    await expectError(
      () =>
        restoreHymn(
          {
            hymnId: first.hymnId,
            restoredBy: testUserId!,
          },
          testPool,
        ),
      'This hymn is not deleted.',
      'Restoring an active hymn should have been rejected.',
    );

    console.log('PASS: Restoring an active hymn rejected.');

    // TEST 14: Verify revision history after restoration.
    const finalHistory = await getTranslationRevisionHistory(
      first.translationId,
      testUserId,
      testPool,
    );

    assert(
      finalHistory.length === 3,
      'Revision history should remain intact after restoration.',
    );

    console.log('PASS: Revision history preserved after restoration.');

    // TEST 15: Verify new revisions are allowed after restoration.
    const fourth = await createTranslationRevision(
      {
        translationId: first.translationId,
        title: `Restored Hymn Revision ${testId}`,
        lyrics: `Lyrics after restoring hymn ${testId}`,
        createdBy: testUserId,
      },
      testPool,
    );

    assert(
      fourth.revisionNumber === 4,
      'New revision after restoration should be revision 4.',
    );

    console.log('PASS: New revision allowed after restoration.');

    console.log('\nAll hymn revision management tests passed.\n');
  } finally {
    try {
      if (createdHymnIds.length > 0) {
        // Remove revision pointers before deleting revision records.
        await testPool.query(
          `UPDATE hymn_translations
           SET current_revision_id = NULL,
               published_revision_id = NULL
           WHERE hymn_id = ANY($1::bigint[])`,
          [createdHymnIds],
        );

        await testPool.query(
          `DELETE FROM hymn_translation_revisions
           WHERE translation_id IN (
             SELECT id
             FROM hymn_translations
             WHERE hymn_id = ANY($1::bigint[])
           )`,
          [createdHymnIds],
        );

        await testPool.query(
          `DELETE FROM hymn_translations
           WHERE hymn_id = ANY($1::bigint[])`,
          [createdHymnIds],
        );

        await testPool.query(
          `DELETE FROM hymns
           WHERE id = ANY($1::bigint[])`,
          [createdHymnIds],
        );
      }

      if (testUserId) {
        await testPool.query('DELETE FROM users WHERE id = $1', [testUserId]);
      }

      console.log('Temporary test records cleaned up.');
    } finally {
      await testPool.end();
    }
  }
}

runTests().catch((error: unknown) => {
  console.error('Test execution failed:', error);
  process.exitCode = 1;
});
