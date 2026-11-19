import { Router } from 'express';
import {
  getSettingsController,
  updateSettingsController,
} from '../controllers/settings.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticate, getSettingsController);
router.patch('/', authenticate, updateSettingsController);

export default router;
