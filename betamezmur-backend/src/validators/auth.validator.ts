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

// Admin registration: email remains required.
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

// Mobile registration: phone is required; email is optional.
const mobileEmailSchema = z
  .union([
    z
      .string()
      .trim()
      .email('Please provide a valid email address.')
      .max(255, 'Email cannot exceed 255 characters.'),
    z.literal(''),
  ])
  .optional();

const mobilePhoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s()-]{7,20}$/, 'Please provide a valid phone number.');

export const mobileRegisterSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must contain at least 2 characters.')
      .max(150, 'Full name cannot exceed 150 characters.'),

    phone: mobilePhoneSchema,

    email: mobileEmailSchema,

    password: registrationPasswordSchema,
  })
  .transform((data) => ({
    ...data,
    email: data.email || undefined,
  }));

// Admin login: email remains required.
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address.')
    .max(255, 'Email cannot exceed 255 characters.'),

  password: loginPasswordSchema,
});

// Mobile login: phone number only.
export const mobileLoginSchema = z.object({
  phone: mobilePhoneSchema,

  password: loginPasswordSchema,
});

// Mobile password recovery.
export const mobilePasswordResetSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must contain at least 2 characters.')
    .max(150, 'Full name cannot exceed 150 characters.'),

  phone: mobilePhoneSchema,

  newPassword: resetPasswordSchemaValidation,
});

// Mobile profile update: full name and phone required; email optional.
export const mobileProfileUpdateSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must contain at least 2 characters.')
      .max(150, 'Full name cannot exceed 150 characters.'),

    phone: mobilePhoneSchema,

    email: mobileEmailSchema,
  })
  .transform((data) => ({
    ...data,
    email: data.email || undefined,
  }));

export const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'A refresh token is required.'),
});

export const logoutSchema = refreshSchema;

// Existing email password recovery remains unchanged.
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
