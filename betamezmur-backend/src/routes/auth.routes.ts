import { Router } from 'express';

import {
  register,
  adminRegister,
  login,
  adminLogin,
  refresh,
  logout,
  me,
} from '../controllers/auth.controller.js';

import {
  forgotPassword,
  resetPassword,
} from '../controllers/password-reset.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';

import {
  registerRateLimiter,
  loginRateLimiter,
  refreshRateLimiter,
  forgotPasswordRateLimiter,
  resetPasswordRateLimiter,
} from '../middleware/auth-rate-limit.middleware.js';

const router = Router();

// Public authentication routes with rate limiting
router.post('/register', registerRateLimiter, register);
router.post('/admin/register', registerRateLimiter, adminRegister);
router.post('/login', loginRateLimiter, login);
router.post('/admin/login', loginRateLimiter, adminLogin);
router.post('/refresh', refreshRateLimiter, refresh);
router.post('/logout', logout);

// Password reset routes
router.post('/forgot-password', forgotPasswordRateLimiter, forgotPassword);
router.post('/reset-password', resetPasswordRateLimiter, resetPassword);

// Protected route
router.get('/me', authenticate, me);

export default router;
