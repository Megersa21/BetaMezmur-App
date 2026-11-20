import { z } from 'zod';

export const auditActionSchema = z.enum([
  'USER_APPROVED',
  'USER_ROLE_CHANGED',
  'USER_SUSPENDED',
  'USER_REACTIVATED',
  'USER_DELETED',
]);

export const listAuditLogsSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),

    action: auditActionSchema.optional(),

    search: z.string().trim().max(150).optional(),

    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date.')
      .optional(),

    to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date.')
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.from && data.to && data.from > data.to) {
      ctx.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'End date must not be earlier than start date.',
      });
    }
  });

export type ListAuditLogsQuery = z.infer<typeof listAuditLogsSchema>;
