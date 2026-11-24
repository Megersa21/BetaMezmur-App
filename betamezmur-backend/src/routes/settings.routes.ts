import { Router } from 'express';

import {
  getSettingsController,
  updateSettingsController,
} from '../controllers/settings.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';

const router = Router();

router.get(
  '/',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN'),
  getSettingsController,
);

router.patch(
  '/',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN'),
  updateSettingsController,
);

export default router;
