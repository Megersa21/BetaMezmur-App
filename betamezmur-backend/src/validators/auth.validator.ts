import { z } from 'zod';

// bcrypt supports passwords up to 72 UTF-8 bytes.
const passwordByteLimit = (password: string) =>
  Buffer.byteLength(password, 'utf8') <= 72;

const registrationPasswordSchema = z
  .string()
  .min(8, 'Password must contain at least 8 characters.')
  .refine(passwordByteLimit, {
    message: 'Password cannot exceed 72 UTF-8 bytes.',
  });

const loginPasswordSchema = z
  .string()
  .min(1, 'Password is required.')
  .refine(passwordByteLimit, {
    message: 'Password cannot exceed 72 UTF-8 bytes.',
  });

const resetPasswordSchemaValidation = z
  .string()
  .min(8, 'Password must contain at least 8 characters.')
  .refine(passwordByteLimit, {
    message: 'Password cannot exceed 72 UTF-8 bytes.',
  });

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

  password: registrationPasswordSchema,
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address.')
    .max(255, 'Email cannot exceed 255 characters.'),

  password: loginPasswordSchema,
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

  password: resetPasswordSchemaValidation,
});
