import { Router } from 'express';

import {
  register,
  login,
  adminLogin,
  refresh,
  logout,
  me,
} from '../controllers/auth.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';

import {
  registerRateLimiter,
  loginRateLimiter,
  refreshRateLimiter,
} from '../middleware/auth-rate-limit.middleware.js';

const router = Router();

// Public authentication routes with rate limiting
router.post('/register', registerRateLimiter, register);
router.post('/login', loginRateLimiter, login);
router.post('/admin/login', loginRateLimiter, adminLogin);
router.post('/refresh', refreshRateLimiter, refresh);
router.post('/logout', logout);

// Protected route
router.get('/me', authenticate, me);

export default router;
