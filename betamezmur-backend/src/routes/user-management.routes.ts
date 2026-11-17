import { Router } from 'express';

import {
  getUsers,
  approveUser,
} from '../controllers/user-management.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';

const router = Router();

// Only authenticated Super Admins can manage users.
router.use(authenticate);
router.use(authorize('SUPER_ADMIN'));

// GET /api/admin/users
router.get('/', getUsers);

// PATCH /api/admin/users/:id/approve
router.patch('/:id/approve', approveUser);

export default router;
