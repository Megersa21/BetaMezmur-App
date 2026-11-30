import { z } from 'zod';

// ======================================================
// ROUTE PARAMETERS
// ======================================================

export const getHymnLanguageParamsSchema = z.object({
  languageId: z.string().regex(/^[1-9]\d*$/, {
    message: 'Language ID must be a positive integer.',
  }),
});
export const getCategoryLanguageParamsSchema = z.object({
  categoryId: z.string().regex(/^[1-9]\d*$/, {
    message: 'Category ID must be a positive integer.',
  }),

  languageId: z.string().regex(/^[1-9]\d*$/, {
    message: 'Language ID must be a positive integer.',
  }),
});

export const getHymnParamsSchema = z.object({
  hymnId: z.string().regex(/^[1-9]\d*$/, {
    message: 'Hymn ID must be a positive integer.',
  }),
});

export const getTranslationParamsSchema = z.object({
  translationId: z.string().regex(/^[1-9]\d*$/, {
    message: 'Translation ID must be a positive integer.',
  }),
});

export const getRevisionParamsSchema = z.object({
  translationId: z.string().regex(/^[1-9]\d*$/, {
    message: 'Translation ID must be a positive integer.',
  }),
  revisionId: z.string().regex(/^[1-9]\d*$/, {
    message: 'Revision ID must be a positive integer.',
  }),
});

// ======================================================
// LIST AND SEARCH PUBLISHED HYMNS
// ======================================================

export const listPublishedHymnsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const searchPublishedHymnsQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, 'Search query cannot be empty.')
    .max(100, 'Search query cannot exceed 100 characters.'),

  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ======================================================
// ADMIN HYMN LISTING
// ======================================================

export const adminHymnStatusSchema = z.enum([
  'DRAFT',
  'PENDING',
  'APPROVED',
  'REJECTED',
]);

export const listAdminHymnsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(100),

  q: z
    .string()
    .trim()
    .min(1, 'Search query cannot be empty.')
    .max(100, 'Search query cannot exceed 100 characters.')
    .optional(),

  status: adminHymnStatusSchema.optional(),

  languageId: z
    .string()
    .regex(/^[1-9]\d*$/, {
      message: 'Language ID must be a positive integer.',
    })
    .optional(),
  categoryId: z
    .string()
    .regex(/^[1-9]\d*$/, {
      message: 'Category ID must be a positive integer.',
    })
    .optional(),

  archived: z
    .preprocess((val) => val === 'true' || val === true, z.boolean())
    .optional(),
});

// ======================================================
// CREATE HYMN AND INITIAL TRANSLATION
// ======================================================

export const createHymnSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Hymn title is required.')
    .max(255, 'Hymn title cannot exceed 255 characters.'),

  lyrics: z.string().refine((value) => value.trim().length > 0, {
    message: 'Hymn lyrics are required.',
  }),
});

// ======================================================
// CREATE TRANSLATION REVISION
// ======================================================

export const createTranslationRevisionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Hymn title is required.')
    .max(255, 'Hymn title cannot exceed 255 characters.'),

  lyrics: z.string().refine((value) => value.trim().length > 0, {
    message: 'Hymn lyrics are required.',
  }),
});

// ======================================================
// REVIEW NOTES
// ======================================================

export const reviewRevisionSchema = z.object({
  reviewNotes: z
    .string()
    .trim()
    .max(1000, 'Review notes cannot exceed 1000 characters.')
    .optional(),
});

// ======================================================
// DELETE HYMN
// ======================================================

export const deleteHymnSchema = z.object({
  deletionReason: z
    .string()
    .trim()
    .min(1, 'A deletion reason is required.')
    .max(1000, 'Deletion reason cannot exceed 1000 characters.'),
});

// ======================================================
// INFERRED TYPES
// ======================================================

export type GetHymnLanguageParams = z.infer<typeof getHymnLanguageParamsSchema>;

export type GetHymnParams = z.infer<typeof getHymnParamsSchema>;

export type GetTranslationParams = z.infer<typeof getTranslationParamsSchema>;

export type GetRevisionParams = z.infer<typeof getRevisionParamsSchema>;

export type CreateHymnBody = z.infer<typeof createHymnSchema>;

export type CreateTranslationRevisionBody = z.infer<
  typeof createTranslationRevisionSchema
>;

export type ReviewRevisionBody = z.infer<typeof reviewRevisionSchema>;

export type DeleteHymnBody = z.infer<typeof deleteHymnSchema>;

export type ListPublishedHymnsQuery = z.infer<
  typeof listPublishedHymnsQuerySchema
>;

export type SearchPublishedHymnsQuery = z.infer<
  typeof searchPublishedHymnsQuerySchema
>;
export type GetCategoryLanguageParams = z.infer<
  typeof getCategoryLanguageParamsSchema
>;

export type ListAdminHymnsQuery = z.infer<typeof listAdminHymnsQuerySchema>;
