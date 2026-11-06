import type { Request, Response, NextFunction } from 'express';

import {
  assignCategoriesToHymn,
  removeCategoryFromHymn,
  getHymnCategories,
  HymnCategoryError,
} from '../services/hymn-category.service.js';

import type { UserRole } from '../middleware/authorize.middleware.js';

function getRouteId(
  value: string | string[] | undefined,
  field: string,
): string {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw new HymnCategoryError(`${field} must be a positive integer.`, 400);
  }

  return value;
}

function getManager(req: Request): {
  userId: string;
  role: UserRole;
} {
  return {
    userId: req.user!.id,
    role: req.user!.role as UserRole,
  };
}

export async function assignHymnCategories(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const hymnId = getRouteId(req.params.hymnId, 'Hymn ID');
    const { categoryIds } = req.body ?? {};

    if (
      !Array.isArray(categoryIds) ||
      categoryIds.some((id: unknown) => typeof id !== 'string')
    ) {
      res.status(400).json({
        success: false,
        message: 'categoryIds must be an array of category ID strings.',
      });
      return;
    }

    const assigned = await assignCategoriesToHymn(
      hymnId,
      categoryIds,
      getManager(req),
    );

    res.status(200).json({
      success: true,
      message: 'Categories assigned successfully.',
      data: {
        hymnId,
        categoryIds: assigned,
      },
    });
  } catch (error) {
    if (error instanceof HymnCategoryError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

export async function removeHymnCategory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const hymnId = getRouteId(req.params.hymnId, 'Hymn ID');
    const categoryId = getRouteId(req.params.categoryId, 'Category ID');

    await removeCategoryFromHymn(hymnId, categoryId, getManager(req));

    res.status(200).json({
      success: true,
      message: 'Category removed from hymn successfully.',
    });
  } catch (error) {
    if (error instanceof HymnCategoryError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

export async function getHymnCategoriesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const hymnId = getRouteId(req.params.hymnId, 'Hymn ID');

    const categories = await getHymnCategories(hymnId);

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    if (error instanceof HymnCategoryError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}
