import 'dotenv/config';

import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';

import { testPool } from '../config/testDatabase.js';

import {
  createHymnTranslation,
  submitTranslationRevision,
  approveTranslationRevision,
} from '../services/hymn-revision.service.js';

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
): Promise<Response> {
  const headers: Record<string, string> = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return fetch(`${API_URL}${path}`, {
    method,
    headers,
  });
}

async function responseText(response: Response): Promise<string> {
  return response.text();
}

async function runRouteTests(): Promise<void> {
  const testId = randomUUID();
  const createdHymnIds: string[] = [];
  const userIds: string[] = [];

  let publishedHymnId = '';
  let publishedTitle = '';
  let publishedSearchTerm = '';

  try {
    console.log('\nStarting hymn API route tests...\n');

    // 1. Find active Amharic language.
    const languageResult = await testPool.query<{ id: string }>(
      `SELECT id
       FROM languages
       WHERE code = 'am'
         AND is_active = TRUE
       LIMIT 1`,
    );

    assertTest(
      languageResult.rows.length > 0,
      'Active Amharic language exists.',
    );

    const languageId = languageResult.rows[0].id;

    // 2. Create temporary users.
    async function createUser(
      role: string,
      label: string,
    ): Promise<{ id: string; email: string }> {
      const email = `hymn-api-${label}-${testId}@example.test`;

      const result = await testPool.query<{ id: string }>(
        `INSERT INTO users (
           full_name,
           email,
           password_hash,
           status,
           role_id
         )
         VALUES (
           $1,
           $2,
           $3,
           'ACTIVE',
           (SELECT id FROM roles WHERE name = $4)
         )
         RETURNING id`,
        [`Hymn API ${label}`, email, `test-hash-${testId}`, role],
      );

      const id = result.rows[0].id;
      userIds.push(id);

      return { id, email };
    }

    const superAdmin = await createUser('SUPER_ADMIN', 'super-admin');
    const languageAdmin = await createUser('LANGUAGE_ADMIN', 'language-admin');
    const unauthorizedLanguageAdmin = await createUser(
      'LANGUAGE_ADMIN',
      'unauthorized-language-admin',
    );
    const ordinaryUser = await createUser('ORDINARY_USER', 'ordinary-user');

    // 3. Assign Amharic to one Language Admin.
    await testPool.query(
      `INSERT INTO language_admins (user_id, language_id)
       VALUES ($1, $2)`,
      [languageAdmin.id, languageId],
    );

    // 4. Create a published hymn.
    publishedTitle = `Hymn API Published ${testId}`;
    publishedSearchTerm = `Published ${testId}`;

    const published = await createHymnTranslation(
      {
        title: publishedTitle,
        lyrics: `Unique published lyrics ${testId}`,
        languageId: Number(languageId),
        createdBy: superAdmin.id,
      },
      testPool,
    );

    publishedHymnId = published.hymnId;
    createdHymnIds.push(published.hymnId);

    await submitTranslationRevision(
      published.translationId,
      published.revisionId,
      superAdmin.id,
      testPool,
    );

    await approveTranslationRevision(
      published.translationId,
      published.revisionId,
      superAdmin.id,
      'Approved by hymn API route test.',
      testPool,
    );

    // 5. Create a separate unpublished draft.
    const draft = await createHymnTranslation(
      {
        title: `Hymn API Draft ${testId}`,
        lyrics: `Unique unpublished draft lyrics ${testId}`,
        languageId: Number(languageId),
        createdBy: superAdmin.id,
      },
      testPool,
    );

    createdHymnIds.push(draft.hymnId);

    console.log('PASS: Published and unpublished test hymns created.');

    // 6. Generate authentication tokens.
    const superAdminToken = createToken(
      superAdmin.id,
      'SUPER_ADMIN',
      superAdmin.email,
    );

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

    // TEST 1: Public hymn listing.
    const listResponse = await request(
      `/api/hymns/languages/${languageId}/hymns?page=1&limit=10`,
      'GET',
    );

    const listBody = await responseText(listResponse);

    assertTest(
      listResponse.status === 200 && listBody.includes(publishedTitle),
      'Public hymn listing returns published hymns.',
    );

    // TEST 2: Unpublished draft is hidden.
    assertTest(
      !listBody.includes(`Hymn API Draft ${testId}`),
      'Public hymn listing hides unpublished drafts.',
    );

    // TEST 3: Public search by title.
    const titleSearch = await request(
      `/api/hymns/languages/${languageId}/hymns/search?q=${encodeURIComponent(publishedSearchTerm)}`,
      'GET',
    );

    const titleSearchBody = await responseText(titleSearch);

    assertTest(
      titleSearch.status === 200 && titleSearchBody.includes(publishedTitle),
      'Public search finds a published hymn by title.',
    );

    // TEST 4: Public search by lyrics.
    const lyricsSearch = await request(
      `/api/hymns/languages/${languageId}/hymns/search?q=${encodeURIComponent(`Unique published lyrics ${testId}`)}`,
      'GET',
    );

    const lyricsSearchBody = await responseText(lyricsSearch);

    assertTest(
      lyricsSearch.status === 200 && lyricsSearchBody.includes(publishedTitle),
      'Public search finds a published hymn by lyrics.',
    );

    // TEST 5: Draft cannot be found through public search.
    const draftSearch = await request(
      `/api/hymns/languages/${languageId}/hymns/search?q=${encodeURIComponent(`Hymn API Draft ${testId}`)}`,
      'GET',
    );

    const draftSearchBody = await responseText(draftSearch);

    assertTest(
      draftSearch.status === 200 &&
        !draftSearchBody.includes(`Hymn API Draft ${testId}`),
      'Public search hides unpublished drafts.',
    );

    // TEST 6: Retrieve a published hymn by ID.
    const getResponse = await request(
      `/api/hymns/${publishedHymnId}/languages/${languageId}`,
      'GET',
    );

    const getBody = await responseText(getResponse);

    assertTest(
      getResponse.status === 200 && getBody.includes(publishedTitle),
      'Published hymn can be retrieved by ID.',
    );

    // TEST 7: Wrong language returns no published hymn.
    const wrongLanguage = await request(
      `/api/hymns/${publishedHymnId}/languages/999999`,
      'GET',
    );

    assertTest(
      wrongLanguage.status === 404,
      'Hymn lookup rejects an unavailable language translation.',
    );

    // TEST 8: Invalid hymn ID.
    const invalidHymnId = await request(
      `/api/hymns/invalid/languages/${languageId}`,
      'GET',
    );

    assertTest(invalidHymnId.status === 400, 'Invalid hymn ID returns 400.');

    // TEST 9: Invalid language ID.
    const invalidLanguage = await request(
      '/api/hymns/languages/invalid/hymns',
      'GET',
    );

    assertTest(
      invalidLanguage.status === 400,
      'Invalid language ID returns 400.',
    );

    // TEST 10: Invalid pagination.
    const invalidPagination = await request(
      `/api/hymns/languages/${languageId}/hymns?page=0&limit=10`,
      'GET',
    );

    assertTest(
      invalidPagination.status === 400,
      'Invalid pagination parameters return 400.',
    );

    // TEST 11: Admin listing requires authentication.
    const missingToken = await request(
      '/api/hymns/admin?page=1&limit=10',
      'GET',
    );

    assertTest(
      missingToken.status === 401,
      'Admin hymn listing without authentication returns 401.',
    );

    // TEST 12: Invalid token is rejected.
    const invalidToken = await request(
      '/api/hymns/admin?page=1&limit=10',
      'GET',
      'invalid.jwt.token',
    );

    assertTest(
      invalidToken.status === 401,
      'Admin hymn listing with an invalid token returns 401.',
    );

    // TEST 13: Super Admin can list hymns.
    const superAdminList = await request(
      `/api/hymns/admin?page=1&limit=100&q=${encodeURIComponent(publishedSearchTerm)}`,
      'GET',
      superAdminToken,
    );

    const superAdminBody = await responseText(superAdminList);

    assertTest(
      superAdminList.status === 200 && superAdminBody.includes(publishedTitle),
      'Super Admin can retrieve admin hymn listings.',
    );

    // TEST 14: Language Admin can list hymns in assigned language.
    const languageAdminList = await request(
      `/api/hymns/admin?page=1&limit=100&q=${encodeURIComponent(publishedSearchTerm)}`,
      'GET',
      languageAdminToken,
    );

    const languageAdminBody = await responseText(languageAdminList);

    assertTest(
      languageAdminList.status === 200 &&
        languageAdminBody.includes(publishedTitle),
      'Language Admin can retrieve hymns in its assigned language.',
    );

    // TEST 15: Unassigned Language Admin cannot see the hymn.
    const unauthorizedList = await request(
      `/api/hymns/admin?page=1&limit=100&q=${encodeURIComponent(publishedSearchTerm)}`,
      'GET',
      unauthorizedLanguageAdminToken,
    );

    const unauthorizedBody = await responseText(unauthorizedList);

    assertTest(
      unauthorizedList.status === 200 &&
        !unauthorizedBody.includes(publishedTitle),
      'Language Admin cannot see hymns in unassigned languages.',
    );

    // TEST 16: Ordinary users cannot access admin listing.
    const ordinaryList = await request(
      '/api/hymns/admin?page=1&limit=10',
      'GET',
      ordinaryUserToken,
    );

    assertTest(
      ordinaryList.status === 403,
      'Ordinary users cannot access admin hymn listings.',
    );

    console.log('\nAll hymn API route tests passed.\n');
  } catch (error) {
    console.error('\nHymn API route tests failed:', error);
    throw error;
  } finally {
    try {
      // Remove language assignments.
      if (userIds.length > 0) {
        await testPool.query(
          `DELETE FROM language_admins
           WHERE user_id = ANY($1::bigint[])`,
          [userIds],
        );
      }

      // Clear revision pointers before deleting revisions.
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
          `DELETE FROM content_sync_changes
           WHERE entity_type = 'HYMN'
             AND entity_id = ANY($1::bigint[])`,
          [createdHymnIds],
        );

        await testPool.query(
          `DELETE FROM hymns
           WHERE id = ANY($1::bigint[])`,
          [createdHymnIds],
        );
      }

      // Remove temporary users.
      if (userIds.length > 0) {
        await testPool.query(
          `DELETE FROM users
           WHERE id = ANY($1::bigint[])`,
          [userIds],
        );
      }

      console.log('Temporary hymn API test records cleaned up.');
    } catch (cleanupError) {
      console.error('Hymn API test cleanup failed:', cleanupError);
      throw cleanupError;
    } finally {
      await testPool.end();
    }
  }
}

runRouteTests().catch(() => {
  process.exitCode = 1;
});
