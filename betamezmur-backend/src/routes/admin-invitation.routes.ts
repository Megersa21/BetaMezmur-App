import { Router } from 'express';

import {
  acceptInvitation,
  createInvitation,
} from '../controllers/admin-invitation.controller';

import {
  getInvitations,
  revokeInvitation,
} from '../controllers/admin-invitation-management.controller';

import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/authorize.middleware';
import { invitationAcceptRateLimiter } from '../middleware/auth-rate-limit.middleware';

const router = Router();

// Only Super Admins and Language Admins can list invitations.
router.get(
  '/',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  getInvitations,
);

// Only Super Admins and Language Admins can create invitations.
router.post(
  '/',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  createInvitation,
);

// Invitees can accept invitations without logging in.
router.post('/accept', invitationAcceptRateLimiter, acceptInvitation);

// Only Super Admins and Language Admins can revoke invitations.
router.delete(
  '/:id',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  revokeInvitation,
);

export default router;
