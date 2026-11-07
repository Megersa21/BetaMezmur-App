import { Router } from 'express';

import {
  createHymn,
  createTranslationRevision,
  submitTranslationRevision,
  approveTranslationRevision,
  rejectTranslationRevision,
  getTranslationRevisionHistoryController,
  getPublishedHymnsByLanguageController,
  getPublishedHymnByIdController,
  searchPublishedHymnsController,
} from '../controllers/hymn.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';

import {
  requireLanguageAccess,
  requireTranslationLanguageAccess,
} from '../middleware/language-access.middleware.js';
import { listAdminHymnsController } from '../controllers/hymn.controller.js';

const router = Router();

// Get published hymns for a language (public endpoint).
router.get(
  '/languages/:languageId/hymns',
  getPublishedHymnsByLanguageController,
);
// Search published hymns by title or lyrics (public endpoint).
router.get(
  '/languages/:languageId/hymns/search',
  searchPublishedHymnsController,
);

// Create a hymn and its initial translation draft.
router.post(
  '/languages/:languageId/hymns',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  requireLanguageAccess('languageId'),
  createHymn,
);
// Get one published hymn by ID and language (public endpoint).
router.get('/:hymnId/languages/:languageId', getPublishedHymnByIdController);
// Admin hymn listing
router.get(
  '/admin',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  listAdminHymnsController,
);
// Create a new draft revision for an existing translation.
router.post(
  '/translations/:translationId/revisions',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  createTranslationRevision,
);

// Submit the current draft revision for administrative review.
router.post(
  '/translations/:translationId/revisions/:revisionId/submit',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  submitTranslationRevision,
);
// Get the complete revision history of a translation.
router.get(
  '/translations/:translationId/revisions',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  getTranslationRevisionHistoryController,
);

// Approve a pending translation revision.
router.post(
  '/translations/:translationId/revisions/:revisionId/approve',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  approveTranslationRevision,
);

// Reject a pending translation revision.
router.post(
  '/translations/:translationId/revisions/:revisionId/reject',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  rejectTranslationRevision,
);

export default router;
