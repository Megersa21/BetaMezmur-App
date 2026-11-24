import { Router } from 'express';

import {
  mobileRegister,
  adminRegister,
  login,
  mobileLogin,
  mobilePasswordReset,
  adminLogin,
  refresh,
  logout,
  me,
  updateMobileProfile,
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

// Admin email-based login
router.post('/login', loginRateLimiter, login);
router.post('/admin/register', registerRateLimiter, adminRegister);
router.post('/admin/login', loginRateLimiter, adminLogin);

// Flutter mobile authentication
router.post('/mobile/register', registerRateLimiter, mobileRegister);
router.post('/mobile/login', loginRateLimiter, mobileLogin);
router.post(
  '/mobile/reset-password',
  forgotPasswordRateLimiter,
  mobilePasswordReset,
);

// Shared session routes
router.post('/refresh', refreshRateLimiter, refresh);
router.post('/logout', logout);

// Admin password recovery
router.post('/forgot-password', forgotPasswordRateLimiter, forgotPassword);
router.post('/reset-password', resetPasswordRateLimiter, resetPassword);

// Protected profile routes
router.get('/me', authenticate, me);
router.put('/mobile/profile', authenticate, updateMobileProfile);

export default router;
