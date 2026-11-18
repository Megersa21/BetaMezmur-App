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

export const createLanguageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Language name must contain at least 2 characters.')
    .max(100, 'Language name cannot exceed 100 characters.'),

  nativeName: z
    .string()
    .trim()
    .min(2, 'Native name must contain at least 2 characters.')
    .max(100, 'Native name cannot exceed 100 characters.'),

  code: z
    .string()
    .trim()
    .regex(/^[a-z]{2,10}$/, {
      message: 'Language code must contain 2–10 lowercase letters.',
    }),
});

export const updateLanguageSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Language name must contain at least 2 characters.')
      .max(100, 'Language name cannot exceed 100 characters.')
      .optional(),

    nativeName: z
      .string()
      .trim()
      .min(2, 'Native name must contain at least 2 characters.')
      .max(100, 'Native name cannot exceed 100 characters.')
      .optional(),

    code: z
      .string()
      .trim()
      .regex(/^[a-z]{2,10}$/, {
        message: 'Language code must contain 2–10 lowercase letters.',
      })
      .optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.nativeName !== undefined ||
      data.code !== undefined,
    {
      message: 'At least one language field must be provided.',
    },
  );

export const updateLanguageStatusSchema = z.object({
  isActive: z.boolean({
    message: 'Language status must be true or false.',
  }),
});

export type ListLanguagesQuery = z.infer<typeof listLanguagesSchema>;

export type GetLanguageParams = z.infer<typeof getLanguageParamsSchema>;

export type CreateLanguageInput = z.infer<typeof createLanguageSchema>;

export type UpdateLanguageInput = z.infer<typeof updateLanguageSchema>;

export type UpdateLanguageStatusInput = z.infer<
  typeof updateLanguageStatusSchema
>;
