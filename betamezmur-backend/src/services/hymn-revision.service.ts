import type { Pool, PoolClient } from 'pg';

import { pool } from '../config/database.js';
import { checkDuplicateLyrics } from './hymn-duplicate.service.js';
import { generateLyricsHash } from '../utils/lyrics.util.js';
import { recordContentSyncChange } from './content-sync-log.service.js';
import { createNotification } from './notification.service.js';
// ======================================================
// TYPES AND INTERFACES
// ======================================================

export interface CreateHymnTranslationInput {
  title: string;
  lyrics: string;
  languageId: number;
  createdBy: string;
}

export interface CreateHymnTranslationResult {
  hymnId: string;
  translationId: string;
  revisionId: string;
  revisionNumber: number;
  status: 'DRAFT';
}

export interface CreateTranslationRevisionInput {
  translationId: string;
  title: string;
  lyrics: string;
  createdBy: string;
}

export interface CreateTranslationRevisionResult {
  translationId: string;
  revisionId: string;
  revisionNumber: number;
  status: 'DRAFT';
}

export interface TranslationRevisionHistoryItem {
  id: string;
  translation_id: string;
  language_id: string;
  revision_number: number;
  title: string;
  lyrics: string;
  lyrics_hash: string;
  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';
  is_current_submission: boolean;
  is_published: boolean;
  created_by: string;
  reviewed_by: string | null;
  reviewed_at: Date | null;
  review_notes: string | null;
  created_at: Date;
  updated_at: Date;
}

type DatabasePool = Pool;

interface LockedTranslation {
  id: string;
  hymn_id: string;
  language_id: string;
  current_revision_id: string | null;
  published_revision_id: string | null;
}

interface LockedTranslationOptions {
  deletedHymnMessage?: string;
}

// ======================================================
// CUSTOM ERROR
// ======================================================

export class HymnRevisionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HymnRevisionError';
  }
}

// ======================================================
// VALIDATION HELPERS
// ======================================================

function validateTitle(title: string): string {
  if (typeof title !== 'string') {
    throw new HymnRevisionError('Hymn title must be a string.');
  }

  const normalizedTitle = title.trim();

  if (!normalizedTitle) {
    throw new HymnRevisionError('Hymn title is required.');
  }

  if (normalizedTitle.length > 255) {
    throw new HymnRevisionError('Hymn title cannot exceed 255 characters.');
  }

  return normalizedTitle;
}

function validatePositiveId(value: string, field: string): void {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new HymnRevisionError(`A valid ${field} is required.`);
  }
}

/**
 * Only recognize unique violations related to the active lyrics
 * uniqueness index. Other unique violations must remain visible
 * as database errors instead of being mislabeled as duplicate lyrics.
 */
function isActiveLyricsUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  if (!('code' in error) || error.code !== '23505') {
    return false;
  }

  if (!('constraint' in error) || typeof error.constraint !== 'string') {
    return false;
  }

  return error.constraint === 'idx_hymn_revisions_language_hash_active';
}

function throwDuplicateLyricsError(error: unknown): never {
  if (isActiveLyricsUniqueViolation(error)) {
    throw new HymnRevisionError(
      'These lyrics already exist in the selected language.',
    );
  }

  throw error;
}

/**
 * Locks an existing translation using one consistent order:
 *
 * 1. Read the translation's hymn ID without locking.
 * 2. Lock the hymn.
 * 3. Check soft deletion.
 * 4. Lock the translation.
 *
 * All revision-changing operations must use this helper.
 * The hymn deletion operation must also lock the hymn first.
 */
async function lockTranslationContext(
  client: PoolClient,
  translationId: string,
  options: LockedTranslationOptions = {},
): Promise<LockedTranslation> {
  const lookupResult = await client.query<{ hymn_id: string }>(
    `
      SELECT hymn_id
      FROM hymn_translations
      WHERE id = $1;
    `,
    [translationId],
  );

  if (lookupResult.rowCount === 0) {
    throw new HymnRevisionError('Hymn translation was not found.');
  }

  const hymnId = lookupResult.rows[0].hymn_id;

  const hymnResult = await client.query<{ deleted_at: Date | null }>(
    `
      SELECT deleted_at
      FROM hymns
      WHERE id = $1
      FOR UPDATE;
    `,
    [hymnId],
  );

  if (hymnResult.rowCount === 0) {
    throw new HymnRevisionError('Hymn was not found.');
  }

  if (hymnResult.rows[0].deleted_at !== null) {
    throw new HymnRevisionError(
      options.deletedHymnMessage ??
        'Cannot perform this operation on a deleted hymn.',
    );
  }

  const translationResult = await client.query<LockedTranslation>(
    `
      SELECT
        id,
        hymn_id,
        language_id,
        current_revision_id,
        published_revision_id
      FROM hymn_translations
      WHERE id = $1
        AND hymn_id = $2
      FOR UPDATE;
    `,
    [translationId, hymnId],
  );

  if (translationResult.rowCount === 0) {
    throw new HymnRevisionError('Hymn translation was not found.');
  }

  return translationResult.rows[0];
}

// ======================================================
// 1. CREATE HYMN AND FIRST TRANSLATION
// ======================================================

/**
 * Creates a hymn, its first language translation,
 * and its initial draft revision.
 */
export async function createHymnTranslation(
  input: CreateHymnTranslationInput,
  db: DatabasePool = pool,
): Promise<CreateHymnTranslationResult> {
  const title = validateTitle(input.title);

  if (!Number.isSafeInteger(input.languageId) || input.languageId <= 0) {
    throw new HymnRevisionError('A valid language ID is required.');
  }

  validatePositiveId(input.createdBy, 'creator ID');

  const lyricsHash = generateLyricsHash(input.lyrics);
  const client = await db.connect();

  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const languageResult = await client.query(
      `
        SELECT id
        FROM languages
        WHERE id = $1
          AND is_active = TRUE
        FOR SHARE;
      `,
      [input.languageId],
    );

    if (languageResult.rowCount === 0) {
      throw new HymnRevisionError(
        'The selected language does not exist or is inactive.',
      );
    }

    const userResult = await client.query(
      `
        SELECT id
        FROM users
        WHERE id = $1
          AND status = 'ACTIVE'
        FOR SHARE;
      `,
      [input.createdBy],
    );

    if (userResult.rowCount === 0) {
      throw new HymnRevisionError('The creator does not exist or is inactive.');
    }

    const duplicateResult = await checkDuplicateLyrics(
      input.languageId,
      input.lyrics,
      client,
    );

    if (duplicateResult.isDuplicate) {
      throw new HymnRevisionError(
        'These lyrics already exist in the selected language.',
      );
    }

    const hymnResult = await client.query<{ id: string }>(
      `
        INSERT INTO hymns (created_by)
        VALUES ($1)
        RETURNING id;
      `,
      [input.createdBy],
    );

    const hymnId = hymnResult.rows[0].id;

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
        VALUES ($1, $2, $3, $4, $5, 'DRAFT', $6)
        RETURNING id;
      `,
      [
        hymnId,
        input.languageId,
        title,
        input.lyrics,
        lyricsHash,
        input.createdBy,
      ],
    );

    const translationId = translationResult.rows[0].id;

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
        VALUES ($1, $2, 1, $3, $4, $5, 'DRAFT', TRUE, FALSE, $6)
        RETURNING id;
      `,
      [
        translationId,
        input.languageId,
        title,
        input.lyrics,
        lyricsHash,
        input.createdBy,
      ],
    );

    const revisionId = revisionResult.rows[0].id;

    await client.query(
      `
        UPDATE hymn_translations
        SET current_revision_id = $1,
            updated_at = NOW()
        WHERE id = $2;
      `,
      [revisionId, translationId],
    );

    await client.query('COMMIT');
    transactionStarted = false;

    return {
      hymnId,
      translationId,
      revisionId,
      revisionNumber: 1,
      status: 'DRAFT',
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throwDuplicateLyricsError(error);
  } finally {
    client.release();
  }
}

// ======================================================
// 2. CREATE A NEW TRANSLATION REVISION
// ======================================================

/**
 * Creates the next draft revision for an existing translation.
 *
 * The previous published revision is never overwritten.
 * Only the previous current submission is superseded.
 */
export async function createTranslationRevision(
  input: CreateTranslationRevisionInput,
  db: DatabasePool = pool,
): Promise<CreateTranslationRevisionResult> {
  validatePositiveId(input.translationId, 'translation ID');
  validatePositiveId(input.createdBy, 'creator ID');

  const title = validateTitle(input.title);
  const lyricsHash = generateLyricsHash(input.lyrics);

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const translation = await lockTranslationContext(
      client,
      input.translationId,
      {
        deletedHymnMessage: 'Cannot create a revision for a deleted hymn.',
      },
    );

    const userResult = await client.query(
      `
        SELECT id
        FROM users
        WHERE id = $1
          AND status = 'ACTIVE'
        FOR SHARE;
      `,
      [input.createdBy],
    );

    if (userResult.rowCount === 0) {
      throw new HymnRevisionError('The creator does not exist or is inactive.');
    }

    const currentResult = await client.query<{ id: string }>(
      `
        SELECT id
        FROM hymn_translation_revisions
        WHERE translation_id = $1
          AND is_current_submission = TRUE
        FOR UPDATE;
      `,
      [input.translationId],
    );

    if (currentResult.rowCount && currentResult.rowCount > 0) {
      await client.query(
        `
          UPDATE hymn_translation_revisions
          SET is_current_submission = FALSE,
              updated_at = NOW()
          WHERE id = $1;
        `,
        [currentResult.rows[0].id],
      );
    }

    const duplicateResult = await checkDuplicateLyrics(
      Number(translation.language_id),
      input.lyrics,
      client,
      String(input.translationId),
    );

    if (duplicateResult.isDuplicate) {
      throw new HymnRevisionError(
        'These lyrics already exist in the selected language.',
      );
    }

    const revisionNumberResult = await client.query<{
      next_revision_number: number;
    }>(
      `
        SELECT COALESCE(MAX(revision_number), 0) + 1
          AS next_revision_number
        FROM hymn_translation_revisions
        WHERE translation_id = $1;
      `,
      [input.translationId],
    );

    const revisionNumber = revisionNumberResult.rows[0].next_revision_number;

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
        VALUES ($1, $2, $3, $4, $5, $6, 'DRAFT', TRUE, FALSE, $7)
        RETURNING id;
      `,
      [
        input.translationId,
        translation.language_id,
        revisionNumber,
        title,
        input.lyrics,
        lyricsHash,
        input.createdBy,
      ],
    );

    const revisionId = revisionResult.rows[0].id;

    await client.query(
      `
        UPDATE hymn_translations
        SET current_revision_id = $1,
            status = 'DRAFT',
            updated_at = NOW()
        WHERE id = $2;
      `,
      [revisionId, input.translationId],
    );

    await client.query('COMMIT');
    transactionStarted = false;

    return {
      translationId: input.translationId,
      revisionId,
      revisionNumber,
      status: 'DRAFT',
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throwDuplicateLyricsError(error);
  } finally {
    client.release();
  }
}

// ======================================================
// 3. SUBMIT A REVISION FOR REVIEW
// ======================================================

/**
 * Submits the current draft revision for administrative review.
 *
 * Only the current DRAFT revision can be submitted.
 * Published lyrics remain unchanged.
 */
export async function submitTranslationRevision(
  translationId: string,
  revisionId: string,
  submittedBy: string,
  db: DatabasePool = pool,
): Promise<{
  translationId: string;
  revisionId: string;
  status: 'PENDING';
}> {
  validatePositiveId(translationId, 'translation ID');
  validatePositiveId(revisionId, 'revision ID');
  validatePositiveId(submittedBy, 'submitter ID');

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const translation = await lockTranslationContext(client, translationId, {
      deletedHymnMessage: 'Cannot submit a revision for a deleted hymn.',
    });
    const submitterResult = await client.query(
      `
    SELECT id
    FROM users
    WHERE id = $1
      AND status = 'ACTIVE'
    FOR SHARE;
  `,
      [submittedBy],
    );

    if (submitterResult.rowCount === 0) {
      throw new HymnRevisionError(
        'The submitter does not exist or is inactive.',
      );
    }

    if (translation.current_revision_id !== revisionId) {
      throw new HymnRevisionError(
        'Only the current revision can be submitted.',
      );
    }

    const revisionResult = await client.query<{
      id: string;
      status: string;
      is_current_submission: boolean;
      is_published: boolean;
      title: string;
      revision_number: number;
      created_by: string;
    }>(
      `
        SELECT
          id,
          status,
          is_current_submission,
          is_published,
          title,
          revision_number,
          created_by::TEXT AS created_by
        FROM hymn_translation_revisions
        WHERE id = $1
          AND translation_id = $2
        FOR UPDATE;
      `,
      [revisionId, translationId],
    );

    if (revisionResult.rowCount === 0) {
      throw new HymnRevisionError('Hymn revision was not found.');
    }

    const revision = revisionResult.rows[0];

    if (
      revision.status !== 'DRAFT' ||
      !revision.is_current_submission ||
      revision.is_published
    ) {
      throw new HymnRevisionError(
        'Only the current unpublished draft can be submitted.',
      );
    }

    await client.query(
      `
        UPDATE hymn_translation_revisions
        SET status = 'PENDING',
            updated_at = NOW()
        WHERE id = $1;
      `,
      [revisionId],
    );

    await client.query(
      `
        UPDATE hymn_translations
        SET status = 'PENDING',
            updated_at = NOW()
        WHERE id = $1;
      `,
      [translationId],
    );

    const reviewerResult = await client.query<{ id: string }>(
      `
        SELECT DISTINCT u.id
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        LEFT JOIN language_admins la ON la.user_id = u.id AND la.language_id = $1
        WHERE u.status = 'ACTIVE'
          AND (r.name IN ('SUPER_ADMIN', 'ADMIN') OR la.language_id IS NOT NULL)
          AND u.id != $2
      `,
      [translation.language_id, submittedBy],
    );

    for (const reviewer of reviewerResult.rows) {
      await createNotification(
        {
          userId: reviewer.id,
          type: 'REVISION_SUBMITTED',
          title: 'New Hymn Revision Submitted',
          message: `A new revision for translation #${translationId} has been submitted for review.`,
          metadata: { translationId, revisionId, submittedBy },
        },
        client,
      );
    }

    await client.query('COMMIT');
    transactionStarted = false;

    return {
      translationId,
      revisionId,
      status: 'PENDING',
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// 4. APPROVE AND PUBLISH A REVISION
// ======================================================

/**
 * Approves and publishes the current pending revision.
 *
 * The previous published revision becomes historical.
 * The newly approved revision becomes the published version.
 */
export async function approveTranslationRevision(
  translationId: string,
  revisionId: string,
  reviewedBy: string,
  reviewNotes?: string,
  db: DatabasePool = pool,
): Promise<{
  translationId: string;
  revisionId: string;
  status: 'APPROVED';
}> {
  validatePositiveId(translationId, 'translation ID');
  validatePositiveId(revisionId, 'revision ID');
  validatePositiveId(reviewedBy, 'reviewer ID');

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const translation = await lockTranslationContext(client, translationId, {
      deletedHymnMessage: 'Cannot approve a revision for a deleted hymn.',
    });

    if (translation.current_revision_id !== revisionId) {
      throw new HymnRevisionError('Only the current revision can be approved.');
    }

    const reviewerResult = await client.query(
      `
        SELECT id
        FROM users
        WHERE id = $1
          AND status = 'ACTIVE'
        FOR SHARE;
      `,
      [reviewedBy],
    );

    if (reviewerResult.rowCount === 0) {
      throw new HymnRevisionError(
        'The reviewer does not exist or is inactive.',
      );
    }

    const revisionResult = await client.query<{
      id: string;
      status: string;
      is_current_submission: boolean;
      is_published: boolean;
      title: string;
      lyrics: string;
      lyrics_hash: string;
      revision_number: number;
      created_by: string;
    }>(
      `
        SELECT
          id,
          status,
          is_current_submission,
          is_published,
          title,
          lyrics,
          lyrics_hash,
          revision_number,
          created_by::TEXT AS created_by
        FROM hymn_translation_revisions
        WHERE id = $1
          AND translation_id = $2
        FOR UPDATE;
      `,
      [revisionId, translationId],
    );

    if (revisionResult.rowCount === 0) {
      throw new HymnRevisionError('Hymn revision was not found.');
    }

    const revision = revisionResult.rows[0];

    if (
      revision.status !== 'PENDING' ||
      !revision.is_current_submission ||
      revision.is_published
    ) {
      throw new HymnRevisionError(
        'Only the current pending revision can be approved.',
      );
    }

    if (translation.published_revision_id !== null) {
      await client.query(
        `
          UPDATE hymn_translation_revisions
          SET is_published = FALSE,
              updated_at = NOW()
          WHERE id = $1
            AND translation_id = $2;
        `,
        [translation.published_revision_id, translationId],
      );
    }

    await client.query(
      `
        UPDATE hymn_translation_revisions
        SET status = 'APPROVED',
            is_published = TRUE,
            is_current_submission = TRUE,
            reviewed_by = $2,
            reviewed_at = NOW(),
            review_notes = $3,
            updated_at = NOW()
        WHERE id = $1;
      `,
      [revisionId, reviewedBy, reviewNotes ?? null],
    );

    await client.query(
      `
        UPDATE hymn_translations
        SET title = $1,
            lyrics = $2,
            lyrics_hash = $3,
            status = 'APPROVED',
            reviewed_by = $4,
            reviewed_at = NOW(),
            review_notes = $5,
            current_revision_id = $6,
            published_revision_id = $6,
            updated_at = NOW()
        WHERE id = $7;
      `,
      [
        revision.title,
        revision.lyrics,
        revision.lyrics_hash,
        reviewedBy,
        reviewNotes ?? null,
        revisionId,
        translationId,
      ],
    );

    await recordContentSyncChange(client, {
      entityType: 'HYMN',
      entityId: translation.hymn_id,
      languageId: translation.language_id,
      operation: 'UPSERT',
    });

    if (revision.created_by && revision.created_by !== reviewedBy) {
      await createNotification(
        {
          userId: revision.created_by,
          type: 'REVISION_APPROVED',
          title: 'Hymn Revision Approved',
          message: `Your revision #${revision.revision_number} ("${revision.title}") has been approved and published.`,
          metadata: {
            translationId,
            revisionId,
            reviewedBy,
            reviewNotes: reviewNotes ?? null,
          },
        },
        client,
      );
    }

    await client.query('COMMIT');
    transactionStarted = false;

    return {
      translationId,
      revisionId,
      status: 'APPROVED',
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// 5. REJECT A REVISION
// ======================================================

/**
 * Rejects the current pending revision.
 *
 * The rejected revision remains in revision history.
 * If an older published revision exists, it remains published
 * and becomes the current revision again.
 */
export async function rejectTranslationRevision(
  translationId: string,
  revisionId: string,
  reviewedBy: string,
  reviewNotes?: string,
  db: DatabasePool = pool,
): Promise<{
  translationId: string;
  revisionId: string;
  status: 'REJECTED';
}> {
  validatePositiveId(translationId, 'translation ID');
  validatePositiveId(revisionId, 'revision ID');
  validatePositiveId(reviewedBy, 'reviewer ID');

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const translation = await lockTranslationContext(client, translationId, {
      deletedHymnMessage: 'Cannot reject a revision for a deleted hymn.',
    });

    if (translation.current_revision_id !== revisionId) {
      throw new HymnRevisionError('Only the current revision can be rejected.');
    }

    const reviewerResult = await client.query(
      `
        SELECT id
        FROM users
        WHERE id = $1
          AND status = 'ACTIVE'
        FOR SHARE;
      `,
      [reviewedBy],
    );

    if (reviewerResult.rowCount === 0) {
      throw new HymnRevisionError(
        'The reviewer does not exist or is inactive.',
      );
    }

    const revisionResult = await client.query<{
      id: string;
      status: string;
      is_current_submission: boolean;
      is_published: boolean;
      title: string;
      revision_number: number;
      created_by: string;
    }>(
      `
        SELECT
          id,
          status,
          is_current_submission,
          is_published,
          title,
          revision_number,
          created_by::TEXT AS created_by
        FROM hymn_translation_revisions
        WHERE id = $1
          AND translation_id = $2
        FOR UPDATE;
      `,
      [revisionId, translationId],
    );

    if (revisionResult.rowCount === 0) {
      throw new HymnRevisionError('Hymn revision was not found.');
    }

    const revision = revisionResult.rows[0];

    if (
      revision.status !== 'PENDING' ||
      !revision.is_current_submission ||
      revision.is_published
    ) {
      throw new HymnRevisionError(
        'Only the current pending revision can be rejected.',
      );
    }

    await client.query(
      `
        UPDATE hymn_translation_revisions
        SET status = 'REJECTED',
            is_current_submission = FALSE,
            is_published = FALSE,
            reviewed_by = $2,
            reviewed_at = NOW(),
            review_notes = $3,
            updated_at = NOW()
        WHERE id = $1;
      `,
      [revisionId, reviewedBy, reviewNotes ?? null],
    );

    if (translation.published_revision_id !== null) {
      await client.query(
        `
          UPDATE hymn_translation_revisions
          SET is_current_submission = TRUE,
              updated_at = NOW()
          WHERE id = $1
            AND translation_id = $2;
        `,
        [translation.published_revision_id, translationId],
      );

      await client.query(
        `
          UPDATE hymn_translations AS translation
          SET title = revision.title,
              lyrics = revision.lyrics,
              lyrics_hash = revision.lyrics_hash,
              status = 'APPROVED',
              reviewed_by = revision.reviewed_by,
              reviewed_at = revision.reviewed_at,
              review_notes = revision.review_notes,
              current_revision_id = revision.id,
              published_revision_id = revision.id,
              updated_at = NOW()
          FROM hymn_translation_revisions AS revision
          WHERE translation.id = $1
            AND revision.id = translation.published_revision_id
            AND revision.translation_id = translation.id;
        `,
        [translationId],
      );
    } else {
      await client.query(
        `
          UPDATE hymn_translations
          SET current_revision_id = NULL,
              status = 'REJECTED',
              reviewed_by = $2,
              reviewed_at = NOW(),
              review_notes = $3,
              updated_at = NOW()
          WHERE id = $1;
        `,
        [translationId, reviewedBy, reviewNotes ?? null],
      );
    }

    if (revision.created_by && revision.created_by !== reviewedBy) {
      await createNotification(
        {
          userId: revision.created_by,
          type: 'REVISION_REJECTED',
          title: 'Hymn Revision Rejected',
          message: `Your revision #${revision.revision_number} ("${revision.title}") was rejected.${reviewNotes ? ` Reason: ${reviewNotes}` : ''}`,
          metadata: {
            translationId,
            revisionId,
            reviewedBy,
            reviewNotes: reviewNotes ?? null,
          },
        },
        client,
      );
    }

    await client.query('COMMIT');
    transactionStarted = false;

    return {
      translationId,
      revisionId,
      status: 'REJECTED',
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// 6. GET COMPLETE REVISION HISTORY
// ======================================================

/**
 * Retrieves the complete revision history of a translation.
 * Results are ordered from oldest to newest revision.
 */
export async function getTranslationRevisionHistory(
  translationId: string,
  requestedBy: string,
  db: DatabasePool = pool,
): Promise<TranslationRevisionHistoryItem[]> {
  validatePositiveId(translationId, 'translation ID');
  validatePositiveId(requestedBy, 'requesting user ID');

  const userResult = await db.query(
    `
    SELECT id
    FROM users
    WHERE id = $1
      AND status = 'ACTIVE';
  `,
    [requestedBy],
  );

  if (userResult.rowCount === 0) {
    throw new HymnRevisionError(
      'The requesting user does not exist or is inactive.',
    );
  }

  const result = await db.query<TranslationRevisionHistoryItem>(
    `
      SELECT
        id,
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
        review_notes,
        created_at,
        updated_at
      FROM hymn_translation_revisions
      WHERE translation_id = $1
      ORDER BY revision_number ASC;
    `,
    [translationId],
  );

  return result.rows;
}
// ======================================================
// 7. SOFT DELETE HYMN
// ======================================================

export interface DeleteHymnInput {
  hymnId: string;
  deletedBy: string;
  deletionReason: string;
}

/**
 * Soft-deletes a hymn.
 *
 * Locks the hymn first to maintain the same locking order
 * used by translation revision operations.
 *
 * All translations and their revision history are preserved.
 */
export async function deleteHymn(
  input: DeleteHymnInput,
  db: DatabasePool = pool,
): Promise<{ hymnId: string; deletedAt: Date }> {
  validatePositiveId(input.hymnId, 'hymn ID');
  validatePositiveId(input.deletedBy, 'administrator ID');

  if (
    typeof input.deletionReason !== 'string' ||
    !input.deletionReason.trim()
  ) {
    throw new HymnRevisionError('A deletion reason is required.');
  }

  if (input.deletionReason.trim().length > 1000) {
    throw new HymnRevisionError(
      'The deletion reason cannot exceed 1000 characters.',
    );
  }

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const hymnResult = await client.query<{
      id: string;
      deleted_at: Date | null;
    }>(
      `
        SELECT id, deleted_at
        FROM hymns
        WHERE id = $1
        FOR UPDATE;
      `,
      [input.hymnId],
    );

    if (hymnResult.rowCount === 0) {
      throw new HymnRevisionError('Hymn was not found.');
    }

    if (hymnResult.rows[0].deleted_at !== null) {
      throw new HymnRevisionError('This hymn is already deleted.');
    }

    const administratorResult = await client.query(
      `
        SELECT id
        FROM users
        WHERE id = $1
          AND status = 'ACTIVE'
        FOR SHARE;
      `,
      [input.deletedBy],
    );

    if (administratorResult.rowCount === 0) {
      throw new HymnRevisionError(
        'The administrator does not exist or is inactive.',
      );
    }

    const deleteResult = await client.query<{ deleted_at: Date }>(
      `
        UPDATE hymns
        SET deleted_at = NOW(),
            deleted_by = $2,
            deletion_reason = $3
        WHERE id = $1
        RETURNING deleted_at;
      `,
      [input.hymnId, input.deletedBy, input.deletionReason.trim()],
    );

    await recordContentSyncChange(client, {
      entityType: 'HYMN',
      entityId: input.hymnId,
      operation: 'DELETE',
    });

    await client.query('COMMIT');
    transactionStarted = false;

    return {
      hymnId: input.hymnId,
      deletedAt: deleteResult.rows[0].deleted_at,
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// 8. RESTORE SOFT-DELETED HYMN
// ======================================================

export interface RestoreHymnInput {
  hymnId: string;
  restoredBy: string;
}

/**
 * Restores a previously soft-deleted hymn.
 *
 * Translation records and revision history are preserved
 * throughout deletion and restoration.
 */
export async function restoreHymn(
  input: RestoreHymnInput,
  db: DatabasePool = pool,
): Promise<{ hymnId: string; restored: true }> {
  validatePositiveId(input.hymnId, 'hymn ID');
  validatePositiveId(input.restoredBy, 'administrator ID');

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const hymnResult = await client.query<{
      id: string;
      deleted_at: Date | null;
    }>(
      `
        SELECT id, deleted_at
        FROM hymns
        WHERE id = $1
        FOR UPDATE;
      `,
      [input.hymnId],
    );

    if (hymnResult.rowCount === 0) {
      throw new HymnRevisionError('Hymn was not found.');
    }

    if (hymnResult.rows[0].deleted_at === null) {
      throw new HymnRevisionError('This hymn is not deleted.');
    }

    const administratorResult = await client.query(
      `
        SELECT id
        FROM users
        WHERE id = $1
          AND status = 'ACTIVE'
        FOR SHARE;
      `,
      [input.restoredBy],
    );

    if (administratorResult.rowCount === 0) {
      throw new HymnRevisionError(
        'The administrator does not exist or is inactive.',
      );
    }

    await client.query(
      `
        UPDATE hymns
        SET deleted_at = NULL,
            deleted_by = NULL,
            deletion_reason = NULL
        WHERE id = $1;
      `,
      [input.hymnId],
    );

    await recordContentSyncChange(client, {
      entityType: 'HYMN',
      entityId: input.hymnId,
      operation: 'UPSERT',
    });
    await client.query('COMMIT');
    transactionStarted = false;

    return {
      hymnId: input.hymnId,
      restored: true,
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}

// ======================================================
// 9. PERMANENTLY DELETE HYMN
// ======================================================

export interface PermanentlyDeleteHymnInput {
  hymnId: string;
  deletedBy: string;
}

/**
 * Permanently deletes a hymn and its dependent content.
 *
 * Locks the hymn first to maintain the existing locking order.
 * Records the deletion in the content synchronization log
 * within the same transaction.
 *
 * PostgreSQL handles dependent translations, revisions,
 * and hymn-category associations through their foreign keys.
 */
export interface PermanentlyDeleteHymnInput {
  hymnId: string;
  deletedBy: string;
}

export async function permanentlyDeleteHymn(
  input: PermanentlyDeleteHymnInput,
  db: DatabasePool = pool,
): Promise<{ hymnId: string; permanentlyDeleted: true }> {
  validatePositiveId(input.hymnId, 'hymn ID');
  validatePositiveId(input.deletedBy, 'administrator ID');

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const hymnResult = await client.query<{
      id: string;
      deleted_at: Date | string | null;
    }>(
      `
        SELECT id, deleted_at
        FROM hymns
        WHERE id = $1
        FOR UPDATE;
      `,
      [input.hymnId],
    );

    if (hymnResult.rowCount === 0) {
      throw new HymnRevisionError('Hymn was not found.');
    }

    if (hymnResult.rows[0].deleted_at === null) {
      throw new HymnRevisionError(
        'Only archived hymns can be permanently deleted.',
      );
    }

    const administratorResult = await client.query(
      `
        SELECT id
        FROM users
        WHERE id = $1
          AND status = 'ACTIVE'
        FOR SHARE;
      `,
      [input.deletedBy],
    );

    if (administratorResult.rowCount === 0) {
      throw new HymnRevisionError(
        'The administrator does not exist or is inactive.',
      );
    }

    // Record permanent deletion for offline content synchronization.
    await recordContentSyncChange(client, {
      entityType: 'HYMN',
      entityId: input.hymnId,
      operation: 'DELETE',
    });

    // Permanently delete the archived hymn.
    await client.query(
      `
        DELETE FROM hymns
        WHERE id = $1;
      `,
      [input.hymnId],
    );

    await client.query('COMMIT');
    transactionStarted = false;

    return {
      hymnId: input.hymnId,
      permanentlyDeleted: true,
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }

    throw error;
  } finally {
    client.release();
  }
}
