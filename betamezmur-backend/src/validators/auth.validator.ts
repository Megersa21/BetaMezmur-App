import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must contain at least 2 characters.')
    .max(150, 'Full name cannot exceed 150 characters.'),

  email: z
    .string()
    .trim()
    .email('Please provide a valid email address.')
    .max(255, 'Email cannot exceed 255 characters.'),

  password: z
    .string()
    .min(8, 'Password must contain at least 8 characters.')
    .max(72, 'Password cannot exceed 128 characters.'),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address.')
    .max(255, 'Email cannot exceed 255 characters.'),

  password: z
    .string()
    .min(1, 'Password is required.')
    .max(128, 'Password cannot exceed 128 characters.'),
});
export const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'A refresh token is required.'),
});

export const logoutSchema = refreshSchema;
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address.')
    .max(255, 'Email cannot exceed 255 characters.'),
});

export const resetPasswordSchema = z.object({
  token: z
    .string()
    .length(64, 'Invalid or expired password-reset token.')
    .regex(/^[a-f0-9]{64}$/, 'Invalid or expired password-reset token.'),

  password: z
    .string()
    .min(8, 'Password must contain at least 8 characters.')
    .max(128, 'Password cannot exceed 128 characters.'),
});
