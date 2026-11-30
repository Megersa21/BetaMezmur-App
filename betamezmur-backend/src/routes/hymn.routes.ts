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
  listAdminHymnsController,
  getHymnContributionsController,
  deleteHymnController,
  restoreHymnController,
  permanentlyDeleteHymnController,
  getPublishedHymnsByCategoryController,
} from '../controllers/hymn.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';

import {
  requireLanguageAccess,
  requireTranslationLanguageAccess,
} from '../middleware/language-access.middleware.js';

const router = Router();

// Public endpoints
router.get(
  '/languages/:languageId/hymns',
  getPublishedHymnsByLanguageController,
);

router.get(
  '/category/:categoryId/language/:languageId',
  getPublishedHymnsByCategoryController,
);

router.get(
  '/languages/:languageId/hymns/search',
  searchPublishedHymnsController,
);

router.get('/:hymnId/languages/:languageId', getPublishedHymnByIdController);

// Create a hymn and its initial translation draft.
router.post(
  '/languages/:languageId/hymns',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  requireLanguageAccess('languageId'),
  createHymn,
);

// Admin hymn listing
router.get(
  '/admin',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  listAdminHymnsController,
);
// Admin hymn contribution report
router.get(
  '/admin/contributions',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  getHymnContributionsController,
);
// Create a new draft revision.
router.post(
  '/translations/:translationId/revisions',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  createTranslationRevision,
);

// Submit a draft revision for review.
router.post(
  '/translations/:translationId/revisions/:revisionId/submit',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  submitTranslationRevision,
);

// Get revision history.
router.get(
  '/translations/:translationId/revisions',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  getTranslationRevisionHistoryController,
);

// Approve a pending revision.
router.post(
  '/translations/:translationId/revisions/:revisionId/approve',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  approveTranslationRevision,
);

// Reject a pending revision.
router.post(
  '/translations/:translationId/revisions/:revisionId/reject',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN'),
  requireTranslationLanguageAccess('translationId'),
  rejectTranslationRevision,
);

// Soft delete hymn
router.delete(
  '/:hymnId',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN'),
  deleteHymnController,
);
// Permanently delete hymn
router.delete(
  '/:hymnId/permanent',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN'),
  permanentlyDeleteHymnController,
);

// Restore soft-deleted hymn
router.post(
  '/:hymnId/restore',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN'),
  restoreHymnController,
);

export default router;
