import { Router } from 'express';
import {
  listNotificationsController,
  getUnreadNotificationCountController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
} from '../controllers/notification.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticate, listNotificationsController);
router.get('/unread-count', authenticate, getUnreadNotificationCountController);
router.patch('/:id/read', authenticate, markNotificationAsReadController);
router.patch('/read-all', authenticate, markAllNotificationsAsReadController);

export default router;
