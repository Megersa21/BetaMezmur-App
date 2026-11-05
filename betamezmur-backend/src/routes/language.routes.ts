import { Router } from 'express';

import { listLanguages } from '../controllers/language.controller.js';

const router = Router();

// Public route: list active languages with pagination.
router.get('/', listLanguages);

export default router;
