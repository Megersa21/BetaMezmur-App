import { Router } from 'express';

import {
  register,
  mobileRegister,
  adminRegister,
  login,
  mobileLogin,
  mobilePasswordReset,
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

// Existing email-based authentication routes
router.post('/register', registerRateLimiter, register);
router.post('/login', loginRateLimiter, login);

// New Flutter mobile authentication routes
router.post('/mobile/register', registerRateLimiter, mobileRegister);
router.post('/mobile/login', loginRateLimiter, mobileLogin);

router.post(
  '/mobile/reset-password',
  forgotPasswordRateLimiter,
  mobilePasswordReset,
);

// Admin website authentication routes
router.post('/admin/register', registerRateLimiter, adminRegister);
router.post('/admin/login', loginRateLimiter, adminLogin);

// Shared session routes
router.post('/refresh', refreshRateLimiter, refresh);
router.post('/logout', logout);

// Password reset routes
router.post('/forgot-password', forgotPasswordRateLimiter, forgotPassword);
router.post('/reset-password', resetPasswordRateLimiter, resetPassword);

// Protected profile route
router.get('/me', authenticate, me);

export default router;
