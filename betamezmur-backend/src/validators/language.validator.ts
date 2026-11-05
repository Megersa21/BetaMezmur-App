import { z } from 'zod';

export const listLanguagesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const getLanguageParamsSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, {
    message: 'Language ID must be a positive integer.',
  }),
});

export type ListLanguagesQuery = z.infer<typeof listLanguagesSchema>;

export type GetLanguageParams = z.infer<typeof getLanguageParamsSchema>;
