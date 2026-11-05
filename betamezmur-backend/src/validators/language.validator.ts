import { z } from 'zod';

export const listLanguagesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListLanguagesQuery = z.infer<typeof listLanguagesSchema>;
