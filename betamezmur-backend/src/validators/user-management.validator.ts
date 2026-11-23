import { z } from 'zod';

// ======================================================
// ROLE SCHEMAS
// ======================================================

const managedRoleSchema = z.enum([
  'SUPER_ADMIN',
  'ADMIN',
  'LANGUAGE_ADMIN',
  'MINOR_ADMIN',
  'ORDINARY_USER',
  'USER',
]);

const assignableAdminRoleSchema = z.enum([
  'ADMIN',
  'LANGUAGE_ADMIN',
  'MINOR_ADMIN',
  'ORDINARY_USER',
]);

const accountTypeSchema = z.enum(['ADMIN', 'MOBILE']);

const languageIdSchema = z.string().regex(/^[1-9]\d*$/, {
  message: 'Language ID must be a positive integer.',
});

const categoryIdSchema = z.string().regex(/^[1-9]\d*$/, {
  message: 'Category ID must be a positive integer.',
});

// ======================================================
// SHARED ROLE ASSIGNMENT VALIDATION
// ======================================================

const validateRoleAssignments = (
  data: {
    role: string;
    languageIds: string[];
    categoryIds: string[];
  },
  context: z.RefinementCtx,
) => {
  const requiresLanguage =
    data.role === 'LANGUAGE_ADMIN' || data.role === 'MINOR_ADMIN';

  if (requiresLanguage && data.languageIds.length !== 1) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message:
        'Language Admins and Minor Admins must have exactly one assigned language.',
      path: ['languageIds'],
    });
  }

  if (!requiresLanguage && data.languageIds.length > 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Admins and Ordinary Users cannot receive language assignments.',
      path: ['languageIds'],
    });
  }

  if (data.role === 'MINOR_ADMIN' && data.categoryIds.length === 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'A Minor Admin must have at least one assigned category.',
      path: ['categoryIds'],
    });
  }

  if (data.role !== 'MINOR_ADMIN' && data.categoryIds.length > 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Only Minor Admins can receive category assignments.',
      path: ['categoryIds'],
    });
  }

  if (new Set(data.languageIds).size !== data.languageIds.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Duplicate language assignments are not allowed.',
      path: ['languageIds'],
    });
  }

  if (new Set(data.categoryIds).size !== data.categoryIds.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Duplicate category assignments are not allowed.',
      path: ['categoryIds'],
    });
  }
};

// ======================================================
// LIST USERS
// ======================================================

export const listUsersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  q: z.string().trim().min(1).max(100).optional(),

  accountType: accountTypeSchema.optional(),

  role: managedRoleSchema.optional(),

  status: z.enum(['PENDING', 'ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
});

// ======================================================
// USER PARAMETERS
// ======================================================

export const getUserParamsSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, {
    message: 'User ID must be a positive integer.',
  }),
});

// ======================================================
// APPROVE PENDING ADMIN ACCOUNT
// ======================================================

export const approveUserSchema = z
  .object({
    role: assignableAdminRoleSchema,
    languageIds: z.array(languageIdSchema).default([]),
    categoryIds: z.array(categoryIdSchema).default([]),
  })
  .superRefine(validateRoleAssignments);

// ======================================================
// UPDATE ADMIN ACCOUNT ROLE
// ======================================================

export const updateUserRoleSchema = z
  .object({
    role: assignableAdminRoleSchema,
    languageIds: z.array(languageIdSchema).default([]),
    categoryIds: z.array(categoryIdSchema).default([]),
  })
  .superRefine(validateRoleAssignments);

// ======================================================
// EXPORTED TYPES
// ======================================================

export type ListUsersQuery = z.infer<typeof listUsersSchema>;

export type GetUserParams = z.infer<typeof getUserParamsSchema>;

export type ApproveUserInput = z.infer<typeof approveUserSchema>;

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
