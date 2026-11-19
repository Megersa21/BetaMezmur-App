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

// All user-management routes require authentication.
router.use(authenticate);

// Both Super Admin and Admin can view users.
router.get('/', authorize('SUPER_ADMIN', 'ADMIN'), getUsers);

// Only Super Admin can approve users and assign roles.
router.patch('/:id/approve', authorize('SUPER_ADMIN'), approveUser);
router.patch('/:id/role', authorize('SUPER_ADMIN'), changeUserRole);

// Only Super Admin can manage account status.
router.patch('/:id/suspend', authorize('SUPER_ADMIN'), suspendManagedUser);

router.patch(
  '/:id/reactivate',
  authorize('SUPER_ADMIN'),
  reactivateManagedUser,
);

// Only Super Admin can delete users.
router.delete('/:id', authorize('SUPER_ADMIN'), deleteManagedUser);

export default router;
