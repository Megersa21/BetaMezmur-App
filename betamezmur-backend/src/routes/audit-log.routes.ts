import { Router } from 'express';

import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.middleware.js';

import { getAuditLogs } from '../controllers/audit-log.controller.js';

const router = Router();

// All audit-log requests require authentication.
router.use(authenticate);

// Only Super Admins and Admins can view audit logs.
router.get('/', authorize('SUPER_ADMIN', 'ADMIN'), getAuditLogs);

export default router;
