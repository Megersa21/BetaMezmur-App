import { Router } from 'express';

import {
  listLanguages,
  getLanguageById,
} from '../controllers/language.controller.js';

const router = Router();

// Public route: list active languages with pagination.
router.get('/', listLanguages);

// Public route: get one active language by ID.
router.get('/:id', getLanguageById);

export default router;
