import { Router } from 'express';

import {
  listCategories,
  listAllCategories,
  getCategory,
  getCategoryBySlugController,
  createCategory,
  updateCategory,
  createCategoryTranslation,
  updateCategoryTranslationController,
} from '../controllers/category.controller.js';
import { getCategoryPublishedHymns } from '../controllers/category.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';
import { requireLanguageAccess } from '../middleware/language-access.middleware.js';

const router = Router();

// Public routes
router.get('/', listCategories);
router.get('/slug/:slug', getCategoryBySlugController);
router.get('/:id', getCategory);

// Super Admin routes
router.get(
  '/admin/all',
  authenticate,
  authorize('SUPER_ADMIN'),
  listAllCategories,
);
router.get(
  '/:categoryId/languages/:languageId/hymns',
  getCategoryPublishedHymns,
);
router.post('/', authenticate, authorize('SUPER_ADMIN'), createCategory);

router.patch('/:id', authenticate, authorize('SUPER_ADMIN'), updateCategory);

// Super Admin and assigned Language Admin routes
router.post(
  '/:id/languages/:languageId/translations',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  requireLanguageAccess('languageId'),
  createCategoryTranslation,
);

router.patch(
  '/:id/languages/:languageId/translations',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  requireLanguageAccess('languageId'),
  updateCategoryTranslationController,
);

export default router;
