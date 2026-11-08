import { z } from 'zod';

export const listUsersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  q: z.string().trim().min(1).max(100).optional(),

  role: z
    .enum(['SUPER_ADMIN', 'LANGUAGE_ADMIN', 'MINOR_ADMIN', 'ORDINARY_USER'])
    .optional(),

  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
});

export const getUserParamsSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, {
    message: 'User ID must be a positive integer.',
  }),
});

export type ListUsersQuery = z.infer<typeof listUsersSchema>;

export type GetUserParams = z.infer<typeof getUserParamsSchema>;
