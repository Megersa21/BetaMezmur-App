import { Router } from 'express';

import {
  listLanguages,
  getLanguageById,
  createLanguage,
  updateLanguage,
} from '../controllers/language.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';

const router = Router();

// Public routes
router.get('/', listLanguages);
router.get('/:id', getLanguageById);

// Super Admin routes
router.post('/', authenticate, authorize('SUPER_ADMIN'), createLanguage);

router.patch('/:id', authenticate, authorize('SUPER_ADMIN'), updateLanguage);

export default router;
