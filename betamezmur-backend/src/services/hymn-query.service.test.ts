import { randomUUID } from 'node:crypto';

import { testPool } from '../config/testDatabase.js';

import {
  createHymnTranslation,
  createTranslationRevision,
  submitTranslationRevision,
  approveTranslationRevision,
} from './hymn-revision.service.js';

import {
  getPublishedHymnsByLanguage,
  getPublishedHymnById,
  searchPublishedHymnsByLanguage,
  getAdminHymns,
} from './hymn-query.service.js';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

async function runTests(): Promise<void> {
  const testId = randomUUID();

  const createdHymnIds: string[] = [];
  const createdTranslationIds: string[] = [];
  let testUserId: string | null = null;

  console.log('\nStarting hymn query service tests...\n');

  try {
    // Create a temporary user.
    const roleResult = await testPool.query<{ id: string }>(
      'SELECT id FROM roles LIMIT 1',
    );

    assert(roleResult.rows.length > 0, 'No role exists in the database.');

    const userResult = await testPool.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, status, role_id)
       VALUES ($1, $2, $3, 'ACTIVE', $4)
       RETURNING id`,
      [
        'Hymn Query Test User',
        `hymn-query-${testId}@example.test`,
        `test-hash-${testId}`,
        roleResult.rows[0].id,
      ],
    );

    testUserId = userResult.rows[0].id;

    // Find two active languages.
    const languageResult = await testPool.query<{
      id: string;
      code: string;
    }>(
      `SELECT id, code
       FROM languages
       WHERE is_active = TRUE
       ORDER BY id
       LIMIT 2`,
    );

    assert(
      languageResult.rows.length >= 2,
      'At least two active languages are required for these tests.',
    );

    const languageId = languageResult.rows[0].id;
    const secondLanguageId = languageResult.rows[1].id;

    // Create a translation and publish its second revision.
    async function createPublishedHymn(
      selectedLanguageId: string,
      title: string,
      lyrics: string,
    ): Promise<{
      hymnId: string;
      translationId: string;
    }> {
      const translation = await createHymnTranslation(
        {
          title: `${title} Initial`,
          lyrics: `${lyrics} Initial`,
          languageId: Number(selectedLanguageId),
          createdBy: testUserId!,
        },
        testPool,
      );

      createdHymnIds.push(translation.hymnId);
      createdTranslationIds.push(translation.translationId);

      const revision = await createTranslationRevision(
        {
          translationId: translation.translationId,
          title,
          lyrics,
          createdBy: testUserId!,
        },
        testPool,
      );

      await submitTranslationRevision(
        translation.translationId,
        revision.revisionId,
        testUserId!,
        testPool,
      );

      await approveTranslationRevision(
        translation.translationId,
        revision.revisionId,
        testUserId!,
        'Approved by hymn query test.',
        testPool,
      );

      return {
        hymnId: translation.hymnId,
        translationId: translation.translationId,
      };
    }

    // Create two published hymns in the first language.
    const firstHymn = await createPublishedHymn(
      languageId,
      `Query Test Alpha ${testId}`,
      `Unique lyrics alpha ${testId}`,
    );

    const secondHymn = await createPublishedHymn(
      languageId,
      `Query Test Beta ${testId}`,
      `Unique lyrics beta ${testId}`,
    );

    // Create one published hymn in another language.
    await createPublishedHymn(
      secondLanguageId,
      `Query Test Other Language ${testId}`,
      `Other language lyrics ${testId}`,
    );

    // Create one unpublished draft in the first language.
    const draft = await createHymnTranslation(
      {
        title: `Query Test Draft ${testId}`,
        lyrics: `Unpublished draft lyrics ${testId}`,
        languageId: Number(languageId),
        createdBy: testUserId,
      },
      testPool,
    );

    createdHymnIds.push(draft.hymnId);
    createdTranslationIds.push(draft.translationId);

    console.log('PASS: Test hymns and revisions created.');

    // Give the test user access to only the first language.
    await testPool.query(
      `INSERT INTO language_admins (user_id, language_id)
       VALUES ($1, $2)`,
      [testUserId, languageId],
    );

    console.log('PASS: Language assignment created.');

    // TEST 1: Published hymn listing.
    const publishedList = await getPublishedHymnsByLanguage(languageId, {
      page: 1,
      limit: 20,
    });

    assert(
      publishedList.pagination.totalItems === 2,
      'Published list should contain exactly two published hymns.',
    );

    assert(
      publishedList.data.length === 2,
      'Published list should return two records.',
    );

    assert(
      publishedList.data.every((hymn) => hymn.languageId === languageId),
      'Published list returned a hymn from another language.',
    );

    assert(
      !publishedList.data.some((hymn) => hymn.hymnId === draft.hymnId),
      'Unpublished draft appeared in the public list.',
    );

    console.log('PASS: Published hymns are listed correctly.');

    // TEST 2: Pagination.
    const firstPage = await getPublishedHymnsByLanguage(languageId, {
      page: 1,
      limit: 1,
    });

    assert(firstPage.data.length === 1, 'First page should contain one hymn.');
    assert(
      firstPage.pagination.totalItems === 2,
      'Incorrect total item count.',
    );
    assert(firstPage.pagination.totalPages === 2, 'Expected two pages.');
    assert(
      firstPage.pagination.hasNextPage,
      'First page should have a next page.',
    );
    assert(
      !firstPage.pagination.hasPreviousPage,
      'First page should not have a previous page.',
    );

    const secondPage = await getPublishedHymnsByLanguage(languageId, {
      page: 2,
      limit: 1,
    });

    assert(
      secondPage.data.length === 1,
      'Second page should contain one hymn.',
    );
    assert(
      secondPage.pagination.hasPreviousPage,
      'Second page should have a previous page.',
    );
    assert(
      !secondPage.pagination.hasNextPage,
      'Second page should not have a next page.',
    );

    console.log('PASS: Published hymn pagination works.');

    // TEST 3: Fetch a published hymn by ID.
    const publishedHymn = await getPublishedHymnById(
      firstHymn.hymnId,
      languageId,
    );
    if (!publishedHymn) {
      throw new Error('Published hymn should be returned.');
    }

    assert(publishedHymn !== null, 'Published hymn was not found.');
    assert(
      publishedHymn.hymnId === firstHymn.hymnId,
      'Returned hymn ID does not match.',
    );
    assert(
      publishedHymn.title === `Query Test Alpha ${testId}`,
      'Published hymn title does not match.',
    );
    assert(
      publishedHymn.lyrics === `Unique lyrics alpha ${testId}`,
      'Published hymn lyrics do not match.',
    );

    console.log('PASS: Published hymn retrieved by ID.');

    // TEST 4: Wrong language must return null.
    const wrongLanguageHymn = await getPublishedHymnById(
      firstHymn.hymnId,
      secondLanguageId,
    );

    assert(
      wrongLanguageHymn === null,
      'Hymn should not be returned for the wrong language.',
    );

    console.log('PASS: Hymn lookup respects language.');

    // TEST 5: Unpublished hymn must not be returned.
    const unpublishedHymn = await getPublishedHymnById(
      draft.hymnId,
      languageId,
    );

    assert(
      unpublishedHymn === null,
      'Unpublished hymn should not be publicly accessible.',
    );

    console.log('PASS: Unpublished hymn is hidden from public lookup.');

    // TEST 6: Search by title.
    const titleSearch = await searchPublishedHymnsByLanguage(languageId, {
      q: `Query Test Alpha ${testId}`,
      page: 1,
      limit: 20,
    });

    assert(
      titleSearch.pagination.totalItems === 1,
      'Title search should return exactly one result.',
    );

    assert(
      titleSearch.data[0]?.hymnId === firstHymn.hymnId,
      'Title search returned the wrong hymn.',
    );

    console.log('PASS: Published hymn title search works.');

    // TEST 7: Search by lyrics.
    const lyricsSearch = await searchPublishedHymnsByLanguage(languageId, {
      q: `Unique lyrics beta ${testId}`,
      page: 1,
      limit: 20,
    });

    assert(
      lyricsSearch.pagination.totalItems === 1,
      'Lyrics search should return exactly one result.',
    );

    assert(
      lyricsSearch.data[0]?.hymnId === secondHymn.hymnId,
      'Lyrics search returned the wrong hymn.',
    );

    console.log('PASS: Published hymn lyrics search works.');

    // TEST 8: Search must not return unpublished drafts.
    const draftSearch = await searchPublishedHymnsByLanguage(languageId, {
      q: `Query Test Draft ${testId}`,
      page: 1,
      limit: 20,
    });

    assert(
      draftSearch.pagination.totalItems === 0,
      'Search returned an unpublished draft.',
    );

    console.log('PASS: Search excludes unpublished drafts.');

    // TEST 9: Super Admin can see hymns across languages.
    const superAdminList = await getAdminHymns(testUserId, 'SUPER_ADMIN', {
      page: 1,
      limit: 100,
    });

    assert(
      superAdminList.pagination.totalItems === 4,
      'Super Admin should see all four test hymns.',
    );

    console.log('PASS: Super Admin can see hymns across languages.');

    // TEST 10: Admin can see hymns across languages.
    const adminList = await getAdminHymns(testUserId, 'ADMIN', {
      page: 1,
      limit: 100,
    });

    assert(
      adminList.pagination.totalItems === 4,
      'Admin should see all four test hymns.',
    );

    console.log('PASS: Admin can see hymns across languages.');

    // TEST 11: Language Admin sees only assigned language.
    const languageAdminList = await getAdminHymns(
      testUserId,
      'LANGUAGE_ADMIN',
      { page: 1, limit: 100 },
    );

    assert(
      languageAdminList.pagination.totalItems === 3,
      'Language Admin should see only the three hymns in the assigned language.',
    );

    assert(
      languageAdminList.data.every((hymn) => hymn.languageId === languageId),
      'Language Admin received a hymn from an unassigned language.',
    );

    console.log('PASS: Language Admin is restricted to assigned language.');

    // TEST 12: Minor Admin sees only assigned language.
    const minorAdminList = await getAdminHymns(testUserId, 'MINOR_ADMIN', {
      page: 1,
      limit: 100,
    });

    assert(
      minorAdminList.pagination.totalItems === 3,
      'Minor Admin should see only the three hymns in the assigned language.',
    );

    assert(
      minorAdminList.data.every((hymn) => hymn.languageId === languageId),
      'Minor Admin received a hymn from an unassigned language.',
    );

    console.log('PASS: Minor Admin is restricted to assigned language.');

    // TEST 13: Filter admin hymns by status.
    const draftList = await getAdminHymns(testUserId, 'LANGUAGE_ADMIN', {
      page: 1,
      limit: 100,
      status: 'DRAFT',
    });

    assert(
      draftList.pagination.totalItems === 1,
      'Draft status filter should return one hymn.',
    );

    assert(
      draftList.data[0]?.hymnId === draft.hymnId,
      'Draft status filter returned the wrong hymn.',
    );

    console.log('PASS: Admin status filter works.');

    // TEST 14: Filter admin hymns by language.
    const languageFilter = await getAdminHymns(testUserId, 'SUPER_ADMIN', {
      page: 1,
      limit: 100,
      languageId,
    });

    assert(
      languageFilter.pagination.totalItems === 3,
      'Language filter should return three hymns.',
    );

    assert(
      languageFilter.data.every((hymn) => hymn.languageId === languageId),
      'Language filter returned a hymn from another language.',
    );

    console.log('PASS: Admin language filter works.');

    // TEST 15: Admin search.
    const adminSearch = await getAdminHymns(testUserId, 'LANGUAGE_ADMIN', {
      page: 1,
      limit: 100,
      q: `Query Test Alpha ${testId}`,
    });

    assert(
      adminSearch.pagination.totalItems === 1,
      'Admin search should return exactly one result.',
    );

    assert(
      adminSearch.data[0]?.hymnId === firstHymn.hymnId,
      'Admin search returned the wrong hymn.',
    );

    console.log('PASS: Admin search works.');

    console.log('\nAll hymn query service tests passed.\n');
  } finally {
    try {
      if (testUserId) {
        await testPool.query('DELETE FROM language_admins WHERE user_id = $1', [
          testUserId,
        ]);
      }

      if (createdHymnIds.length > 0) {
        await testPool.query(
          `UPDATE hymn_translations
           SET current_revision_id = NULL,
               published_revision_id = NULL
           WHERE hymn_id = ANY($1::bigint[])`,
          [createdHymnIds],
        );

        await testPool.query(
          `DELETE FROM hymn_translation_revisions
           WHERE translation_id = ANY($1::bigint[])`,
          [createdTranslationIds],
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
