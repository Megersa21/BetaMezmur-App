import { Router } from 'express';
import {
  acceptInvitation,
  createInvitation,
} from '../controllers/admin-invitation.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/authorize.middleware';
import { invitationAcceptRateLimiter } from '../middleware/auth-rate-limit.middleware';

const router = Router();

// Only Super Admins and Language Admins can send invitations.
router.post(
  '/',
  authenticate,
  authorize('SUPER_ADMIN', 'LANGUAGE_ADMIN'),
  createInvitation,
);

// Invitees can accept an invitation without logging in.
router.post('/accept', invitationAcceptRateLimiter, acceptInvitation);

export default router;
