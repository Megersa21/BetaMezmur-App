import 'dotenv/config';

import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';

import { testPool } from '../config/testDatabase.js';

const API_URL = process.env.API_BASE_URL || 'http://localhost:5000';

function assertTest(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`FAIL: ${message}`);
  }

  console.log(`PASS: ${message}`);
}

function createToken(userId: string, role: string, email: string): string {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret || secret.length < 64) {
    throw new Error('JWT_ACCESS_SECRET is missing or invalid.');
  }

  return jwt.sign({ sub: userId, role, email }, secret, {
    algorithm: 'HS256',
    expiresIn: '15m',
  });
}

async function request(
  path: string,
  method: string,
  token?: string,
  body?: unknown,
): Promise<Response> {
  const headers: Record<string, string> = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  return fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function runRouteTests(): Promise<void> {
  const client = await testPool.connect();

  let userIds: string[] = [];
  let categoryIds: string[] = [];
  let hymnId = '';

  try {
    console.log('\nStarting hymn category API route tests...\n');

    // 1. Create temporary users.
    async function createUser(
      role: string,
      label: string,
    ): Promise<{ id: string; email: string }> {
      const email = `hymn-route-${label}-${randomUUID()}@example.invalid`;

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
        [`Hymn Route ${label}`, email, role],
      );

      return { id: result.rows[0].id, email };
    }

    const superAdmin = await createUser('SUPER_ADMIN', 'super-admin');
    const admin = await createUser('ADMIN', 'admin');
    const languageAdmin = await createUser('LANGUAGE_ADMIN', 'language-admin');
    const unauthorizedLanguageAdmin = await createUser(
      'LANGUAGE_ADMIN',
      'unauthorized-language-admin',
    );
    const ordinaryUser = await createUser('ORDINARY_USER', 'ordinary-user');

    userIds = [
      superAdmin.id,
      admin.id,
      languageAdmin.id,
      unauthorizedLanguageAdmin.id,
      ordinaryUser.id,
    ];

    // 2. Give one Language Admin access to Amharic.
    await client.query(
      `
        INSERT INTO language_admins (user_id, language_id)
        VALUES ($1, 1);
      `,
      [languageAdmin.id],
    );

    // 3. Create a temporary hymn and translation.
    const hymnResult = await client.query<{ id: string }>(
      `
        INSERT INTO hymns (created_by)
        VALUES ($1)
        RETURNING id;
      `,
      [superAdmin.id],
    );

    hymnId = hymnResult.rows[0].id;

    const testLyrics = 'Temporary lyrics for hymn category API testing.';

    const { generateLyricsHash } = await import('../utils/lyrics.util.js');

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
        VALUES ($1, 1, 'Hymn Route Test', $2, $3, 'DRAFT', $4);
      `,
      [hymnId, testLyrics, generateLyricsHash(testLyrics), superAdmin.id],
    );

    // 4. Create four temporary categories.
    for (let i = 1; i <= 4; i++) {
      const slug = `hymn-route-${i}-${randomUUID().slice(0, 8)}`;

      const result = await client.query<{ id: string }>(
        `
          INSERT INTO categories (slug)
          VALUES ($1)
          RETURNING id;
        `,
        [slug],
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
        [categoryId, `Route Test Category ${i}`],
      );
    }

    // Fixtures must be committed before HTTP requests.
    await client.query('COMMIT');

    const [firstCategory, secondCategory, thirdCategory, inactiveCategory] =
      categoryIds;

    // 5. Generate tokens.
    const superAdminToken = createToken(
      superAdmin.id,
      'SUPER_ADMIN',
      superAdmin.email,
    );

    const adminToken = createToken(admin.id, 'ADMIN', admin.email);

    const languageAdminToken = createToken(
      languageAdmin.id,
      'LANGUAGE_ADMIN',
      languageAdmin.email,
    );

    const unauthorizedLanguageAdminToken = createToken(
      unauthorizedLanguageAdmin.id,
      'LANGUAGE_ADMIN',
      unauthorizedLanguageAdmin.email,
    );

    const ordinaryUserToken = createToken(
      ordinaryUser.id,
      'ORDINARY_USER',
      ordinaryUser.email,
    );

    // TEST 1: Public GET works without authentication.
    const publicGet = await request(`/api/hymns/${hymnId}/categories`, 'GET');

    assertTest(
      publicGet.status === 200,
      'Anyone can retrieve hymn categories without logging in.',
    );

    // TEST 2: POST without token is rejected.
    const missingToken = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      undefined,
      { categoryIds: [firstCategory] },
    );

    assertTest(
      missingToken.status === 401,
      'Assigning categories without authentication returns 401.',
    );

    // TEST 3: Invalid token is rejected.
    const invalidToken = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      'invalid.jwt.token',
      { categoryIds: [firstCategory] },
    );

    assertTest(
      invalidToken.status === 401,
      'Assigning categories with an invalid token returns 401.',
    );

    // TEST 4: Super Admin can assign categories.
    const superAdminAssign = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      superAdminToken,
      { categoryIds: [firstCategory, secondCategory] },
    );

    console.log('\n===== SUPER ADMIN API DEBUG =====');
    console.log('Status:', superAdminAssign.status);
    console.log('Response:', await superAdminAssign.clone().text());
    console.log('Hymn ID:', hymnId);
    console.log('Category IDs:', [firstCategory, secondCategory]);
    console.log('=================================\n');

    assertTest(
      superAdminAssign.status === 200,
      'Super Admin can assign multiple categories.',
    );

    // TEST 5: GET retrieves assigned categories.
    const getAssigned = await request(`/api/hymns/${hymnId}/categories`, 'GET');

    const getBody = (await getAssigned.json()) as {
      data?: Array<{ id: string }>;
    };

    assertTest(
      getAssigned.status === 200 &&
        Array.isArray(getBody.data) &&
        getBody.data.length === 2,
      'GET returns the two assigned categories.',
    );

    // TEST 6: Admin can assign a category.
    const adminAssign = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      adminToken,
      { categoryIds: [thirdCategory] },
    );

    assertTest(adminAssign.status === 200, 'Admin can assign categories.');

    // TEST 7: Language Admin can assign a category in its language.
    const languageAdminAssign = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      languageAdminToken,
      { categoryIds: [inactiveCategory] },
    );

    assertTest(
      languageAdminAssign.status === 200,
      'Language Admin can assign categories in an authorized language.',
    );

    // TEST 8: Language Admin without language access is rejected.
    const unauthorizedAssign = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      unauthorizedLanguageAdminToken,
      { categoryIds: [firstCategory] },
    );

    assertTest(
      unauthorizedAssign.status === 403,
      'Language Admin without access receives 403.',
    );

    // TEST 9: Ordinary users cannot assign categories.
    const ordinaryAssign = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      ordinaryUserToken,
      { categoryIds: [firstCategory] },
    );

    assertTest(
      ordinaryAssign.status === 403,
      'Ordinary users cannot assign categories.',
    );

    // TEST 10: Duplicate IDs are handled successfully.
    const duplicateAssign = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      superAdminToken,
      { categoryIds: [firstCategory, firstCategory] },
    );

    assertTest(
      duplicateAssign.status === 200,
      'Duplicate category IDs are handled without an API error.',
    );

    // TEST 11: Invalid request body is rejected.
    const invalidBody = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      superAdminToken,
      { categoryIds: 'not-an-array' },
    );

    assertTest(
      invalidBody.status === 400,
      'Invalid category assignment body returns 400.',
    );

    // TEST 12: Invalid hymn ID is rejected.
    const invalidHymnId = await request('/api/hymns/invalid/categories', 'GET');

    assertTest(invalidHymnId.status === 400, 'Invalid hymn ID returns 400.');

    // TEST 13: Invalid category ID is rejected.
    const invalidCategoryId = await request(
      `/api/hymns/${hymnId}/categories/invalid`,
      'DELETE',
      superAdminToken,
    );

    assertTest(
      invalidCategoryId.status === 400,
      'Invalid category ID returns 400.',
    );

    // TEST 14: Super Admin can remove an assigned category.
    const removeCategory = await request(
      `/api/hymns/${hymnId}/categories/${firstCategory}`,
      'DELETE',
      superAdminToken,
    );

    assertTest(
      removeCategory.status === 200,
      'Super Admin can remove an assigned category.',
    );

    // TEST 15: Removing the same category again returns 404.
    const removeAgain = await request(
      `/api/hymns/${hymnId}/categories/${firstCategory}`,
      'DELETE',
      superAdminToken,
    );

    assertTest(
      removeAgain.status === 404,
      'Removing a category that is no longer assigned returns 404.',
    );

    // TEST 16: DELETE without authentication is rejected.
    const deleteWithoutToken = await request(
      `/api/hymns/${hymnId}/categories/${secondCategory}`,
      'DELETE',
    );

    assertTest(
      deleteWithoutToken.status === 401,
      'Removing categories without authentication returns 401.',
    );

    // TEST 17: Mark a category inactive and verify rejection.
    await client.query(
      'UPDATE categories SET is_active = FALSE WHERE id = $1;',
      [inactiveCategory],
    );

    const inactiveAssign = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      superAdminToken,
      { categoryIds: [inactiveCategory] },
    );

    assertTest(
      inactiveAssign.status === 400,
      'Inactive categories cannot be assigned through the API.',
    );

    // TEST 18: Nonexistent category is rejected.
    const nonexistentAssign = await request(
      `/api/hymns/${hymnId}/categories`,
      'POST',
      superAdminToken,
      { categoryIds: ['999999999'] },
    );

    assertTest(
      nonexistentAssign.status === 400,
      'Nonexistent category IDs are rejected.',
    );

    console.log('\nHymn category API route tests completed.');
  } catch (error) {
    console.error('\nHymn category API route tests failed:', error);
    throw error;
  } finally {
    try {
      // Remove language assignments first.
      if (userIds.length > 0) {
        await client.query(
          'DELETE FROM language_admins WHERE user_id = ANY($1::bigint[]);',
          [userIds],
        );
      }

      // Remove hymn and its related sync records.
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

      // Remove temporary categories.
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

      // Remove temporary users.
      if (userIds.length > 0) {
        await client.query('DELETE FROM users WHERE id = ANY($1::bigint[]);', [
          userIds,
        ]);
      }

      console.log('\nTemporary API test records cleaned up.');
    } catch (cleanupError) {
      console.error('\nAPI test cleanup failed:', cleanupError);
      throw cleanupError;
    } finally {
      client.release();
      await testPool.end();
    }
  }
}

runRouteTests().catch(() => {
  process.exitCode = 1;
});
