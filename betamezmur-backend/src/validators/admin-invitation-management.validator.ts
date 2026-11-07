import { z } from 'zod';

export const listAdminInvitationsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED']).optional(),
});

export const revokeAdminInvitationSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type ListAdminInvitationsQuery = z.infer<
  typeof listAdminInvitationsSchema
>;

export type RevokeAdminInvitationParams = z.infer<
  typeof revokeAdminInvitationSchema
>;
