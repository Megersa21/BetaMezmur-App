import { randomUUID } from 'node:crypto';

import { testPool } from '../config/testDatabase.js';
import { generateLyricsHash } from '../utils/lyrics.util.js';
import {
  assignCategoriesToHymn,
  removeCategoryFromHymn,
  getHymnCategories,
  HymnCategoryError,
} from './hymn-category.service.js';

import type { UserRole } from '../middleware/authorize.middleware.js';

function assertTest(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`FAIL: ${message}`);
  }

  console.log(`PASS: ${message}`);
}

async function expectServiceError(
  callback: () => Promise<unknown>,
  expectedStatus: number,
  message: string,
): Promise<void> {
  try {
    await callback();
    assertTest(false, message);
  } catch (error) {
    if (
      error instanceof HymnCategoryError &&
      error.statusCode === expectedStatus
    ) {
      assertTest(true, message);
      return;
    }

    if (error instanceof Error && error.message.startsWith('FAIL:')) {
      throw error;
    }

    throw error;
  }
}

async function runHymnCategoryTests(): Promise<void> {
  const client = await testPool.connect();

  let userIds: string[] = [];
  let categoryIds: string[] = [];
  let hymnId = '';

  try {
    console.log('\nStarting hymn category service tests...\n');

    // 1. Create temporary users with different roles.
    async function createUser(role: string, label: string): Promise<string> {
      const result = await client.query<{ id: string }>(
        `
          INSERT INTO users (
            full_name,
            email,
            password_hash,
            role_id
          )
          VALUES (
            $1,
            $2,
            'temporary-test-hash',
            (SELECT id FROM roles WHERE name = $3)
          )
          RETURNING id;
        `,
        [
          `Hymn Category ${label}`,
          `hymn-category-${label}-${randomUUID()}@example.invalid`,
          role,
        ],
      );

      return result.rows[0].id;
    }

    const superAdminId = await createUser('SUPER_ADMIN', 'super-admin');
    const adminId = await createUser('ADMIN', 'admin');
    const languageAdminId = await createUser(
      'LANGUAGE_ADMIN',
      'language-admin',
    );
    const unauthorizedLanguageAdminId = await createUser(
      'LANGUAGE_ADMIN',
      'unauthorized-language-admin',
    );
    const ordinaryUserId = await createUser('ORDINARY_USER', 'ordinary-user');
    const minorAdminId = await createUser('MINOR_ADMIN', 'minor-admin');

    userIds = [
      superAdminId,
      adminId,
      languageAdminId,
      unauthorizedLanguageAdminId,
      ordinaryUserId,
      minorAdminId,
    ];

    // 2. Assign the Language Admin access to Amharic.
    await client.query(
      `
        INSERT INTO language_admins (user_id, language_id)
        VALUES ($1, 1);
      `,
      [languageAdminId],
    );

    await client.query(
      `
        INSERT INTO minor_admins (user_id, language_id)
        VALUES ($1, 1);
      `,
      [minorAdminId],
    );

    // 3. Create a temporary hymn and its Amharic translation.
    const hymnResult = await client.query<{ id: string }>(
      `
        INSERT INTO hymns (created_by)
        VALUES ($1)
        RETURNING id;
      `,
      [superAdminId],
    );

    hymnId = hymnResult.rows[0].id;

    const testLyrics = 'Temporary hymn lyrics for category testing.';

    const lyricsHash = generateLyricsHash(testLyrics);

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
    VALUES ($1, 1, 'Hymn Category Test', $2, $3, 'DRAFT', $4);
  `,
      [hymnId, testLyrics, lyricsHash, superAdminId],
    );

    // 4. Create four temporary categories.
    const categorySlugs = [
      `category-test-one-${randomUUID().slice(0, 8)}`,
      `category-test-two-${randomUUID().slice(0, 8)}`,
      `category-test-three-${randomUUID().slice(0, 8)}`,
      `category-test-inactive-${randomUUID().slice(0, 8)}`,
    ];

    for (let i = 0; i < categorySlugs.length; i++) {
      const result = await client.query<{ id: string }>(
        `
          INSERT INTO categories (slug)
          VALUES ($1)
          RETURNING id;
        `,
        [categorySlugs[i]],
      );

      const categoryId = result.rows[0].id;
      categoryIds.push(categoryId);

      await client.query(
        `
          INSERT INTO category_translations (
            category_id,
            language_id,
            name
          )
          VALUES ($1, 1, $2);
        `,
        [categoryId, `Test Category ${i + 1}`],
      );
    }

    const [firstCategory, secondCategory, thirdCategory, inactiveCategory] =
      categoryIds;

    await client.query(
      `
    INSERT INTO minor_admin_categories (
      user_id,
      category_id,
      language_id
    )
    VALUES ($1, $2, 1);
  `,
      [minorAdminId, firstCategory],
    );

    // Commit fixtures because the service uses separate connections.
    await client.query('COMMIT');
    const superAdmin = {
      userId: superAdminId,
      role: 'SUPER_ADMIN' as UserRole,
    };

    const admin = {
      userId: adminId,
      role: 'ADMIN' as UserRole,
    };

    const languageAdmin = {
      userId: languageAdminId,
      role: 'LANGUAGE_ADMIN' as UserRole,
    };

    const unauthorizedLanguageAdmin = {
      userId: unauthorizedLanguageAdminId,
      role: 'LANGUAGE_ADMIN' as UserRole,
    };

    const ordinaryUser = {
      userId: ordinaryUserId,
      role: 'ORDINARY_USER' as UserRole,
    };

    const minorAdmin = {
      userId: minorAdminId,
      role: 'MINOR_ADMIN' as UserRole,
    };

    // TEST 1: Super Admin assigns multiple categories.
    const assigned = await assignCategoriesToHymn(
      hymnId,
      [firstCategory, secondCategory],
      superAdmin,
      testPool,
    );

    assertTest(
      assigned.length === 2 &&
        assigned.includes(firstCategory) &&
        assigned.includes(secondCategory),
      'Super Admin can assign multiple categories to a hymn.',
    );

    // TEST 2: Retrieve assigned categories.
    const retrieved = await getHymnCategories(hymnId, testPool);

    assertTest(
      retrieved.length === 2,
      'Assigned categories can be retrieved successfully.',
    );

    // TEST 3: Duplicate category IDs are handled.
    const duplicateResult = await assignCategoriesToHymn(
      hymnId,
      [firstCategory, firstCategory],
      superAdmin,
      testPool,
    );

    assertTest(
      duplicateResult.length === 1,
      'Duplicate category IDs are handled without duplicate assignments.',
    );

    // TEST 4: Reassigning an existing category does not add another row.
    const syncBeforeDuplicate = await client.query<{ count: string }>(
      `
        SELECT COUNT(*)::text AS count
        FROM content_sync_changes
        WHERE entity_type = 'HYMN'
          AND entity_id = $1;
      `,
      [hymnId],
    );

    assertTest(
      Number(syncBeforeDuplicate.rows[0].count) === 1,
      'Repeated assignment does not create an unnecessary sync change.',
    );

    // TEST 5: Inactive categories are rejected.
    await client.query(
      'UPDATE categories SET is_active = FALSE WHERE id = $1;',
      [inactiveCategory],
    );

    await expectServiceError(
      () =>
        assignCategoriesToHymn(
          hymnId,
          [inactiveCategory],
          superAdmin,
          testPool,
        ),
      400,
      'Inactive categories cannot be assigned.',
    );

    // TEST 6: Nonexistent categories are rejected.
    await expectServiceError(
      () => assignCategoriesToHymn(hymnId, ['999999999'], superAdmin, testPool),
      400,
      'Nonexistent categories cannot be assigned.',
    );

    // TEST 7: Language Admin can assign categories to an accessible hymn.
    const languageAdminResult = await assignCategoriesToHymn(
      hymnId,
      [thirdCategory],
      languageAdmin,
      testPool,
    );

    assertTest(
      languageAdminResult.includes(thirdCategory),
      'Language Admin can assign categories to a hymn in an assigned language.',
    );

    // TEST 8: Language Admin without access is rejected.
    await expectServiceError(
      () =>
        assignCategoriesToHymn(
          hymnId,
          [firstCategory],
          unauthorizedLanguageAdmin,
          testPool,
        ),
      403,
      'Language Admin without access to the hymn is rejected.',
    );

    // TEST 9: Ordinary users cannot assign categories.
    await expectServiceError(
      () =>
        assignCategoriesToHymn(hymnId, [firstCategory], ordinaryUser, testPool),
      403,
      'Ordinary users cannot assign categories.',
    );

    // TEST 10: Admin role should be accepted by the service,
    // because the category routes explicitly authorize ADMIN.
    try {
      await assignCategoriesToHymn(hymnId, [firstCategory], admin, testPool);

      assertTest(
        true,
        'Admin can assign categories as permitted by the routes.',
      );
    } catch (error) {
      if (error instanceof HymnCategoryError) {
        assertTest(
          false,
          `Admin can assign categories as permitted by the routes (service returned ${error.statusCode}).`,
        );
      } else {
        throw error;
      }
    }

    // TEST 11: Minor Admin can assign an explicitly assigned category.
    const minorAdminResult = await assignCategoriesToHymn(
      hymnId,
      [firstCategory],
      minorAdmin,
      testPool,
    );
    assertTest(
      minorAdminResult.includes(firstCategory),
      'Minor Admin can assign an explicitly assigned category.',
    );

    // TEST 12: Minor Admin cannot assign an unassigned category.
    await expectServiceError(
      () =>
        assignCategoriesToHymn(hymnId, [secondCategory], minorAdmin, testPool),
      403,
      'Minor Admin cannot assign a category not assigned to their account.',
    );

    // TEST 13: Minor Admin cannot remove an unassigned category.
    await expectServiceError(
      () =>
        removeCategoryFromHymn(hymnId, secondCategory, minorAdmin, testPool),
      403,
      'Minor Admin cannot remove a category not assigned to their account.',
    );

    // TEST 14: Super Admin can remove a category.
    await removeCategoryFromHymn(hymnId, firstCategory, superAdmin, testPool);

    const afterRemoval = await getHymnCategories(hymnId, testPool);

    assertTest(
      !afterRemoval.some((category) => category.id === firstCategory),
      'Super Admin can remove an assigned category.',
    );

    // TEST 12: Removing an unassigned category returns 404.
    await expectServiceError(
      () => removeCategoryFromHymn(hymnId, firstCategory, superAdmin, testPool),
      404,
      'Removing a category that is not assigned returns 404.',
    );

    // TEST 13: Removing a category records a sync change.
    const syncAfterRemoval = await client.query<{ count: string }>(
      `
        SELECT COUNT(*)::text AS count
        FROM content_sync_changes
        WHERE entity_type = 'HYMN'
          AND entity_id = $1;
      `,
      [hymnId],
    );

    assertTest(
      Number(syncAfterRemoval.rows[0].count) >= 3,
      'Category removal records a content sync change.',
    );

    console.log('\nHymn category service tests completed.');
  } catch (error) {
    console.error('\nHymn category tests failed:', error);
    throw error;
  } finally {
    try {
      // Remove all temporary records.
      if (hymnId) {
        await client.query(
          `
            DELETE FROM content_sync_changes
            WHERE entity_type = 'HYMN'
              AND entity_id = $1;
          `,
          [hymnId],
        );

        await client.query('DELETE FROM hymns WHERE id = $1;', [hymnId]);
      }

      if (categoryIds.length > 0) {
        await client.query(
          `
            DELETE FROM content_sync_changes
            WHERE entity_type = 'CATEGORY'
              AND entity_id = ANY($1::bigint[]);
          `,
          [categoryIds],
        );

        await client.query(
          'DELETE FROM categories WHERE id = ANY($1::bigint[]);',
          [categoryIds],
        );
      }

      if (userIds.length > 0) {
        await client.query('DELETE FROM users WHERE id = ANY($1::bigint[]);', [
          userIds,
        ]);
      }

      console.log('\nTemporary hymn category test records cleaned up.');
    } catch (cleanupError) {
      console.error('\nTest cleanup failed:', cleanupError);
      throw cleanupError;
    } finally {
      client.release();
      await testPool.end();
    }
  }
}

runHymnCategoryTests().catch(() => {
  process.exitCode = 1;
});
