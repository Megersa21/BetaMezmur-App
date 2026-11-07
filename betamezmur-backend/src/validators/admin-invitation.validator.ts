import { z } from 'zod';

export const createAdminInvitationSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address.')
    .max(255)
    .transform((value) => value.toLowerCase()),

  role: z.enum(['LANGUAGE_ADMIN', 'MINOR_ADMIN']),

  languageId: z.coerce
    .number()
    .int('Language ID must be an integer.')
    .positive('Language ID must be positive.'),
});

export const acceptAdminInvitationSchema = z.object({
  token: z.string().regex(/^[a-fA-F0-9]{64}$/, 'Invalid invitation token.'),

  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must contain at least 2 characters.')
    .max(150, 'Full name cannot exceed 150 characters.'),

  password: z
    .string()
    .min(8, 'Password must contain at least 8 characters.')
    .max(72, 'Password cannot exceed 72 characters.'),
});

export type CreateAdminInvitationInput = z.infer<
  typeof createAdminInvitationSchema
>;

export type AcceptAdminInvitationInput = z.infer<
  typeof acceptAdminInvitationSchema
>;
