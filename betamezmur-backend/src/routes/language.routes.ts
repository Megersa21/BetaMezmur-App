import { Router } from 'express';

import {
  listLanguages,
  listAllLanguages,
  getLanguageById,
  createLanguage,
  updateLanguage,
  updateLanguageStatus,
} from '../controllers/language.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';

const router = Router();

// Public routes
router.get('/', listLanguages);

// Super Admin routes
router.get('/admin', authenticate, authorize('SUPER_ADMIN'), listAllLanguages);

router.post('/', authenticate, authorize('SUPER_ADMIN'), createLanguage);

router.patch(
  '/:id/status',
  authenticate,
  authorize('SUPER_ADMIN'),
  updateLanguageStatus,
);

router.patch('/:id', authenticate, authorize('SUPER_ADMIN'), updateLanguage);

// Public route for an active language
router.get('/:id', getLanguageById);

export default router;
