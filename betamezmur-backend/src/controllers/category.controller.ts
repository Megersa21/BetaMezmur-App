import type { Request, Response } from 'express';
import { z } from 'zod';

import {
  getCategories,
  getAssignedCategories,
  getCategoryById,
  getCategoryBySlug,
  createCategory as createCategoryService,
  updateCategoryById,
  deleteCategoryById,
  addCategoryTranslation,
  updateCategoryTranslation,
  CategoryServiceError,
} from '../services/category.service.js';

import {
  listCategoriesSchema,
  getCategoryParamsSchema,
  getCategoryBySlugParamsSchema,
  createCategorySchema,
  updateCategorySchema,
  createCategoryTranslationSchema,
  updateCategoryTranslationSchema,
} from '../validators/category.validator.js';
import { getPublishedHymnsByCategoryAndLanguage } from '../services/hymn-query.service.js';

import { listPublishedHymnsQuerySchema } from '../validators/hymn.validator.js';
// ======================================================
// COMMON VALIDATORS
// ======================================================

const languageIdSchema = z.string().regex(/^[1-9]\d*$/, {
  message: 'Language ID must be a positive integer.',
});

// ======================================================
// LIST ACTIVE CATEGORIES — PUBLIC
// ======================================================

export async function listCategories(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const validation = listCategoriesSchema.safeParse(req.query);

    if (!validation.success) {
      res.status(400).json({
        message: 'Invalid category query parameters.',
        errors: validation.error.flatten(),
      });
      return;
    }

    const result = await getCategories(validation.data, false);

    res.status(200).json(result);
  } catch (error) {
    console.error('List categories error:', error);

    res.status(500).json({
      message: 'Failed to retrieve categories.',
    });
  }
}

// ======================================================
// LIST ALL CATEGORIES — ADMIN
// ======================================================

export async function listAllCategories(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const validation = listCategoriesSchema.safeParse(req.query);

    if (!validation.success) {
      res.status(400).json({
        message: 'Invalid category query parameters.',
        errors: validation.error.flatten(),
      });
      return;
    }

    const result = await getCategories(validation.data, true);

    res.status(200).json({
      success: true,
      message: 'Categories retrieved successfully.',
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('List all categories error:', error);

    res.status(500).json({
      message: 'Failed to retrieve categories.',
    });
  }
}

export async function listAssignedCategories(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    if (req.user.role !== 'LANGUAGE_ADMIN' && req.user.role !== 'MINOR_ADMIN') {
      res.status(403).json({
        success: false,
        message: 'You are not authorized to view assigned categories.',
      });
      return;
    }

    const validation = listCategoriesSchema.safeParse(req.query);

    if (!validation.success) {
      res.status(400).json({
        message: 'Invalid category query parameters.',
        errors: validation.error.flatten(),
      });
      return;
    }

    const result = await getAssignedCategories(
      req.user.id,
      req.user.role,
      validation.data,
    );

    res.status(200).json({
      success: true,
      message: 'Assigned categories retrieved successfully.',
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('List assigned categories error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to retrieve assigned categories.',
    });
  }
}

// ======================================================
// GET CATEGORY BY ID — PUBLIC
// ======================================================

export async function getCategory(req: Request, res: Response): Promise<void> {
  try {
    const validation = getCategoryParamsSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        message: 'Invalid category ID.',
        errors: validation.error.flatten(),
      });
      return;
    }

    const category = await getCategoryById(validation.data.id);

    if (!category) {
      res.status(404).json({
        message: 'Category not found.',
      });
      return;
    }

    res.status(200).json({ data: category });
  } catch (error) {
    console.error('Get category error:', error);

    res.status(500).json({
      message: 'Failed to retrieve category.',
    });
  }
}

// ======================================================
// GET CATEGORY BY SLUG — PUBLIC
// ======================================================

export async function getCategoryBySlugController(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const validation = getCategoryBySlugParamsSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        message: 'Invalid category slug.',
        errors: validation.error.flatten(),
      });
      return;
    }

    const category = await getCategoryBySlug(validation.data.slug);

    if (!category) {
      res.status(404).json({
        message: 'Category not found.',
      });
      return;
    }

    res.status(200).json({ data: category });
  } catch (error) {
    console.error('Get category by slug error:', error);

    res.status(500).json({
      message: 'Failed to retrieve category.',
    });
  }
}

// ======================================================
// CREATE CATEGORY — SUPER_ADMIN
// ======================================================

export async function createCategory(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const validation = createCategorySchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: 'Invalid category data.',
        errors: validation.error.flatten(),
      });
      return;
    }

    const category = await createCategoryService(validation.data);

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: category,
    });
  } catch (error) {
    if (error instanceof CategoryServiceError) {
      res.status(error.statusCode).json({
        message: error.message,
      });
      return;
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      res.status(409).json({
        message: 'A category with this slug or translation already exists.',
      });
      return;
    }

    console.error('Create category error:', error);

    res.status(500).json({
      message: 'Failed to create category.',
    });
  }
}

// ======================================================
// UPDATE CATEGORY — SUPER_ADMIN
// ======================================================

export async function updateCategory(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const paramsValidation = getCategoryParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        message: 'Invalid category ID.',
        errors: paramsValidation.error.flatten(),
      });
      return;
    }

    const bodyValidation = updateCategorySchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        message: 'Invalid category update data.',
        errors: bodyValidation.error.flatten(),
      });
      return;
    }

    const category = await updateCategoryById(
      paramsValidation.data.id,
      bodyValidation.data,
    );

    if (!category) {
      res.status(404).json({
        message: 'Category not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      data: category,
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      res.status(409).json({
        message: 'A category with this slug already exists.',
      });
      return;
    }

    console.error('Update category error:', error);

    res.status(500).json({
      message: 'Failed to update category.',
    });
  }
}

// ======================================================
// DELETE CATEGORY — SUPER_ADMIN ONLY
// ======================================================

export async function deleteCategoryController(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const validation = getCategoryParamsSchema.safeParse({
      id: req.params.id,
    });

    if (!validation.success) {
      res.status(400).json({
        message: 'Invalid category ID.',
        errors: validation.error.flatten(),
      });
      return;
    }

    const deleted = await deleteCategoryById(validation.data.id);

    if (!deleted) {
      res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    if (error instanceof CategoryServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error('Delete category error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to delete category.',
    });
  }
}

// ======================================================
// ADD CATEGORY TRANSLATION
// ======================================================

export async function createCategoryTranslation(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const paramsValidation = getCategoryParamsSchema.safeParse({
      id: req.params.id,
    });

    if (!paramsValidation.success) {
      res.status(400).json({
        message: 'Invalid category ID.',
        errors: paramsValidation.error.flatten(),
      });
      return;
    }

    const languageIdValidation = languageIdSchema.safeParse(
      req.params.languageId,
    );

    if (!languageIdValidation.success) {
      res.status(400).json({
        message: 'Invalid language ID.',
        errors: languageIdValidation.error.flatten(),
      });
      return;
    }

    const bodyValidation = createCategoryTranslationSchema.safeParse({
      ...req.body,
      languageId: languageIdValidation.data,
    });

    if (!bodyValidation.success) {
      res.status(400).json({
        message: 'Invalid category translation data.',
        errors: bodyValidation.error.flatten(),
      });
      return;
    }

    const category = await addCategoryTranslation(
      paramsValidation.data.id,
      bodyValidation.data,
    );

    if (!category) {
      res.status(404).json({
        message: 'Category not found.',
      });
      return;
    }

    res.status(201).json({
      success: true,
      message: 'Category translation added successfully.',
      data: category,
    });
  } catch (error) {
    if (error instanceof CategoryServiceError) {
      res.status(error.statusCode).json({
        message: error.message,
      });
      return;
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      res.status(409).json({
        message: 'A translation already exists for this language.',
      });
      return;
    }

    console.error('Add category translation error:', error);

    res.status(500).json({
      message: 'Failed to add category translation.',
    });
  }
}

// ======================================================
// UPDATE CATEGORY TRANSLATION
// ======================================================

export async function updateCategoryTranslationController(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const paramsValidation = getCategoryParamsSchema.safeParse({
      id: req.params.id,
    });

    if (!paramsValidation.success) {
      res.status(400).json({
        message: 'Invalid category ID.',
        errors: paramsValidation.error.flatten(),
      });
      return;
    }

    const languageIdValidation = languageIdSchema.safeParse(
      req.params.languageId,
    );

    if (!languageIdValidation.success) {
      res.status(400).json({
        message: 'Invalid language ID.',
        errors: languageIdValidation.error.flatten(),
      });
      return;
    }

    const bodyValidation = updateCategoryTranslationSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        message: 'Invalid category translation update data.',
        errors: bodyValidation.error.flatten(),
      });
      return;
    }

    const category = await updateCategoryTranslation(
      paramsValidation.data.id,
      languageIdValidation.data,
      bodyValidation.data,
    );

    if (!category) {
      res.status(404).json({
        message: 'Category translation not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Category translation updated successfully.',
      data: category,
    });
  } catch (error) {
    console.error('Update category translation error:', error);

    res.status(500).json({
      message: 'Failed to update category translation.',
    });
  }
}
// ======================================================
// GET PUBLISHED HYMNS BY CATEGORY AND LANGUAGE — PUBLIC
// ======================================================

export async function getCategoryPublishedHymns(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const categoryValidation = getCategoryParamsSchema.safeParse({
      id: req.params.categoryId,
    });

    if (!categoryValidation.success) {
      res.status(400).json({
        message: 'Invalid category ID.',
        errors: categoryValidation.error.flatten(),
      });
      return;
    }

    const languageValidation = languageIdSchema.safeParse(
      req.params.languageId,
    );

    if (!languageValidation.success) {
      res.status(400).json({
        message: 'Invalid language ID.',
        errors: languageValidation.error.flatten(),
      });
      return;
    }

    const queryValidation = listPublishedHymnsQuerySchema.safeParse(req.query);

    if (!queryValidation.success) {
      res.status(400).json({
        message: 'Invalid pagination parameters.',
        errors: queryValidation.error.flatten(),
      });
      return;
    }

    const result = await getPublishedHymnsByCategoryAndLanguage(
      categoryValidation.data.id,
      languageValidation.data,
      queryValidation.data,
    );

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Get category published hymns error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to retrieve category hymns.',
    });
  }
}
