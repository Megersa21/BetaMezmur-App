import { z } from 'zod';

// ======================================================
// COMMON VALIDATORS
// ======================================================

const positiveIdSchema = z.string().regex(/^[1-9]\d*$/, {
  message: 'ID must be a positive integer.',
});

const categorySlugSchema = z
  .string()
  .trim()
  .min(1, 'Category slug is required.')
  .max(100, 'Category slug cannot exceed 100 characters.')
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message:
      'Slug must contain lowercase letters, numbers, and single hyphens.',
  });

// ======================================================
// LIST CATEGORIES
// ======================================================

export const listCategoriesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  languageId: positiveIdSchema.optional(),
});

// ======================================================
// CATEGORY PARAMETERS
// ======================================================

export const getCategoryParamsSchema = z.object({
  id: positiveIdSchema,
});

export const getCategoryBySlugParamsSchema = z.object({
  slug: categorySlugSchema,
});

// ======================================================
// CATEGORY TRANSLATIONS
// ======================================================

const categoryTranslationSchema = z.object({
  languageId: positiveIdSchema,

  name: z
    .string()
    .trim()
    .min(2, 'Category name must contain at least 2 characters.')
    .max(150, 'Category name cannot exceed 150 characters.'),

  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters.')
    .optional(),
});

// ======================================================
// CREATE CATEGORY
// ======================================================

export const createCategorySchema = z.object({
  slug: categorySlugSchema,

  translations: z
    .array(categoryTranslationSchema)
    .min(1, 'At least one category translation is required.')
    .max(20, 'A category cannot have more than 20 initial translations.')
    .superRefine((translations, ctx) => {
      const languageIds = translations.map(
        (translation) => translation.languageId,
      );

      if (new Set(languageIds).size !== languageIds.length) {
        ctx.addIssue({
          code: 'custom',
          message: 'Duplicate language translations are not allowed.',
        });
      }
    }),
});

// ======================================================
// UPDATE CATEGORY
// ======================================================

export const updateCategorySchema = z
  .object({
    slug: categorySlugSchema.optional(),

    isActive: z.boolean().optional(),
  })
  .refine((data) => data.slug !== undefined || data.isActive !== undefined, {
    message: 'At least one category field must be provided.',
  });

// ======================================================
// ADD CATEGORY TRANSLATION
// ======================================================

export const createCategoryTranslationSchema = categoryTranslationSchema;

// ======================================================
// UPDATE CATEGORY TRANSLATION
// ======================================================

export const updateCategoryTranslationSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Category name must contain at least 2 characters.')
      .max(150, 'Category name cannot exceed 150 characters.')
      .optional(),

    description: z
      .string()
      .trim()
      .max(2000, 'Description cannot exceed 2000 characters.')
      .nullable()
      .optional(),
  })
  .refine((data) => data.name !== undefined || data.description !== undefined, {
    message: 'At least one translation field must be provided.',
  });

// ======================================================
// EXPORTED TYPES
// ======================================================

export type ListCategoriesQuery = z.infer<typeof listCategoriesSchema>;

export type GetCategoryParams = z.infer<typeof getCategoryParamsSchema>;

export type GetCategoryBySlugParams = z.infer<
  typeof getCategoryBySlugParamsSchema
>;

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export type CreateCategoryTranslationInput = z.infer<
  typeof createCategoryTranslationSchema
>;

export type UpdateCategoryTranslationInput = z.infer<
  typeof updateCategoryTranslationSchema
>;
