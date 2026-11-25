import { Router } from 'express';

import {
  mobileRegister,
  mobileRecover,
  adminRegister,
  login,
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

// Admin authentication
router.post('/login', loginRateLimiter, login);
router.post('/admin/register', registerRateLimiter, adminRegister);
router.post('/admin/login', loginRateLimiter, adminLogin);

// Mobile authentication
router.post('/mobile/register', registerRateLimiter, mobileRegister);
router.post('/mobile/recover', loginRateLimiter, mobileRecover);

// Shared session management
router.post('/refresh', refreshRateLimiter, refresh);
router.post('/logout', logout);

// Admin password recovery remains unchanged
router.post('/forgot-password', forgotPasswordRateLimiter, forgotPassword);
router.post('/reset-password', resetPasswordRateLimiter, resetPassword);

// Authenticated user endpoints
router.get('/me', authenticate, me);
router.put('/mobile/profile', authenticate, updateMobileProfile);

export default router;
