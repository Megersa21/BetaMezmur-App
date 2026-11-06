import { Router } from 'express';

import {
  assignHymnCategories,
  removeHymnCategory,
  getHymnCategoriesController,
} from '../controllers/hymn-category.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';

const router = Router();

// Public: retrieve categories assigned to a hymn.
router.get('/:hymnId/categories', getHymnCategoriesController);

// Super Admin and Language Admin: assign multiple categories.
router.post(
  '/:hymnId/categories',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  assignHymnCategories,
);

// Super Admin and Language Admin: remove one category.
router.delete(
  '/:hymnId/categories/:categoryId',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  removeHymnCategory,
);

export default router;
