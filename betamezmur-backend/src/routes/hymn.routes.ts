import { Router } from 'express';

import { createHymn } from '../controllers/hymn.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';
import { requireLanguageAccess } from '../middleware/language-access.middleware.js';

const router = Router();

// Create a hymn and its initial translation draft.
// Super Admin, assigned Language Admin, or assigned Minor Admin.
router.post(
  '/languages/:languageId/hymns',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  requireLanguageAccess('languageId'),
  createHymn,
);

export default router;
