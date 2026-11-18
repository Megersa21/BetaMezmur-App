import { Router } from 'express';

import {
  getUsers,
  approveUser,
  changeUserRole,
  suspendManagedUser,
  reactivateManagedUser,
  deleteManagedUser,
} from '../controllers/user-management.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';

const router = Router();

// Only authenticated Super Admins can manage users.
router.use(authenticate);
router.use(authorize('SUPER_ADMIN'));

// GET /api/admin/users
router.get('/', getUsers);

// Pending-user approval
router.patch('/:id/approve', approveUser);

// Role, language and category assignments
router.patch('/:id/role', changeUserRole);

// Account status
router.patch('/:id/suspend', suspendManagedUser);
router.patch('/:id/reactivate', reactivateManagedUser);

// Account deletion
router.delete('/:id', deleteManagedUser);

export default router;
