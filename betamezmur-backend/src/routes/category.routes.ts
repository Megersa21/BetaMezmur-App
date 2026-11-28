import { Router } from 'express';

import {
  listCategories,
  listAllCategories,
  listAssignedCategories,
  getCategory,
  getCategoryBySlugController,
  createCategory,
  updateCategory,
  deleteCategoryController,
  createCategoryTranslation,
  getCategoryPublishedHymns,
  updateCategoryTranslationController,
} from '../controllers/category.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';
import { requireLanguageAccess } from '../middleware/language-access.middleware.js';

const router = Router();

// Public routes
router.get('/', listCategories);
// Assigned categories for Language Admin and Minor Admin
router.get(
  '/admin/assigned',
  authenticate,
  authorize('LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  listAssignedCategories,
);
router.get('/slug/:slug', getCategoryBySlugController);
router.get('/:id', getCategory);

// Super Admin and Admin routes
router.get(
  '/admin/all',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN'),
  listAllCategories,
);

router.get(
  '/:categoryId/languages/:languageId/hymns',
  getCategoryPublishedHymns,
);

router.post(
  '/',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN'),
  createCategory,
);

router.patch(
  '/:id',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN'),
  updateCategory,
);
// Super Admin only
router.delete(
  '/:id',
  authenticate,
  authorize('SUPER_ADMIN'),
  deleteCategoryController,
);

// Super Admin, Admin and assigned Language Admin routes
router.post(
  '/:id/languages/:languageId/translations',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN'),
  requireLanguageAccess('languageId'),
  createCategoryTranslation,
);

router.patch(
  '/:id/languages/:languageId/translations',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN'),
  requireLanguageAccess('languageId'),
  updateCategoryTranslationController,
);

export default router;
