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

// Super Admin, Admin and Language Admin: assign categories.
router.post(
  '/:hymnId/categories',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  assignHymnCategories,
);

// Super Admin, Admin and Language Admin: remove categories.
router.delete(
  '/:hymnId/categories/:categoryId',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN'),
  removeHymnCategory,
);

export default router;
