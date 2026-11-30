import type { Request, Response, NextFunction } from 'express';

import {
  createHymnTranslation as createHymnTranslationService,
  createTranslationRevision as createTranslationRevisionService,
  submitTranslationRevision as submitTranslationRevisionService,
  approveTranslationRevision as approveTranslationRevisionService,
  rejectTranslationRevision as rejectTranslationRevisionService,
  deleteHymn as deleteHymnService,
  restoreHymn as restoreHymnService,
  permanentlyDeleteHymn as permanentlyDeleteHymnService,
  getTranslationRevisionHistory,
  HymnRevisionError,
} from '../services/hymn-revision.service.js';

import {
  getHymnLanguageParamsSchema,
  getHymnParamsSchema,
  getCategoryLanguageParamsSchema,
  getTranslationParamsSchema,
  getRevisionParamsSchema,
  createHymnSchema,
  createTranslationRevisionSchema,
  reviewRevisionSchema,
  deleteHymnSchema,
  listAdminHymnsQuerySchema,
  listPublishedHymnsQuerySchema,
  searchPublishedHymnsQuerySchema,
} from '../validators/hymn.validator.js';

import {
  getPublishedHymnsByLanguage,
  getPublishedHymnsByCategoryAndLanguage,
  getPublishedHymnById,
  searchPublishedHymnsByLanguage,
  getAdminHymns,
} from '../services/hymn-query.service.js';
import {
  getHymnContributions,
  type HymnContributionRole,
} from '../services/hymn-contribution.service.js';
// ======================================================
// CREATE HYMN WITH INITIAL TRANSLATION
// ======================================================

export async function createHymn(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const paramsValidation = getHymnLanguageParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyValidation = createHymnSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid hymn information.',
        errors: bodyValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const languageId = Number(paramsValidation.data.languageId);

    if (!Number.isSafeInteger(languageId)) {
      res.status(400).json({
        success: false,
        message: 'Language ID is outside the supported range.',
      });
      return;
    }

    const result = await createHymnTranslationService({
      title: bodyValidation.data.title,
      lyrics: bodyValidation.data.lyrics,
      languageId,
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Hymn draft created successfully.',
      data: result,
    });
  } catch (error) {
    if (error instanceof HymnRevisionError) {
      const isDuplicate = error.message.includes('already exist');

      res.status(isDuplicate ? 409 : 400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// ======================================================
// CREATE TRANSLATION REVISION
// ======================================================

export async function createTranslationRevision(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const paramsValidation = getTranslationParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid translation ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyValidation = createTranslationRevisionSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid revision information.',
        errors: bodyValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await createTranslationRevisionService({
      translationId: paramsValidation.data.translationId,
      title: bodyValidation.data.title,
      lyrics: bodyValidation.data.lyrics,
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Translation revision created successfully.',
      data: result,
    });
  } catch (error) {
    if (error instanceof HymnRevisionError) {
      const isDuplicate = error.message.includes('already exist');

      res.status(isDuplicate ? 409 : 400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// ======================================================
// GET PUBLISHED HYMNS BY LANGUAGE
// ======================================================

export async function getPublishedHymnsByLanguageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidation = getHymnLanguageParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const queryValidation = listPublishedHymnsQuerySchema.safeParse(req.query);

    if (!queryValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters.',
        errors: queryValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const languageId = Number(paramsValidation.data.languageId);

    if (!Number.isSafeInteger(languageId)) {
      res.status(400).json({
        success: false,
        message: 'Language ID is outside the supported range.',
      });
      return;
    }

    const result = await getPublishedHymnsByLanguage(
      paramsValidation.data.languageId,
      queryValidation.data,
    );

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}
// ======================================================
// GET PUBLISHED HYMNS BY CATEGORY AND LANGUAGE
// ======================================================

export async function getPublishedHymnsByCategoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidation = getCategoryLanguageParamsSchema.safeParse(
      req.params,
    );

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid category or language ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const queryValidation = listPublishedHymnsQuerySchema.safeParse(req.query);

    if (!queryValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters.',
        errors: queryValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const { categoryId, languageId } = paramsValidation.data;

    if (
      !Number.isSafeInteger(Number(categoryId)) ||
      !Number.isSafeInteger(Number(languageId))
    ) {
      res.status(400).json({
        success: false,
        message: 'Category or language ID is outside the supported range.',
      });
      return;
    }

    const result = await getPublishedHymnsByCategoryAndLanguage(
      categoryId,
      languageId,
      queryValidation.data,
    );

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}
// ======================================================
// SEARCH PUBLISHED HYMNS BY LANGUAGE
// ======================================================

export async function searchPublishedHymnsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidation = getHymnLanguageParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const queryValidation = searchPublishedHymnsQuerySchema.safeParse(
      req.query,
    );

    if (!queryValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid search parameters.',
        errors: queryValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const languageId = Number(paramsValidation.data.languageId);

    if (!Number.isSafeInteger(languageId)) {
      res.status(400).json({
        success: false,
        message: 'Language ID is outside the supported range.',
      });
      return;
    }

    const result = await searchPublishedHymnsByLanguage(
      paramsValidation.data.languageId,
      queryValidation.data,
    );

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

// ======================================================
// GET INDIVIDUAL PUBLISHED HYMN
// ======================================================

export async function getPublishedHymnByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidation = getHymnParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid hymn ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const languageValidation = getHymnLanguageParamsSchema.safeParse({
      languageId: req.params.languageId,
    });

    if (!languageValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language ID.',
        errors: languageValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const hymn = await getPublishedHymnById(
      paramsValidation.data.hymnId,
      languageValidation.data.languageId,
    );

    if (!hymn) {
      res.status(404).json({
        success: false,
        message: 'Published hymn not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: hymn,
    });
  } catch (error) {
    next(error);
  }
}

// ======================================================
// SUBMIT TRANSLATION REVISION FOR REVIEW
// ======================================================

export async function submitTranslationRevision(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const validation = getRevisionParamsSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid revision information.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await submitTranslationRevisionService(
      validation.data.translationId,
      validation.data.revisionId,
      req.user.id,
    );

    res.status(200).json({
      success: true,
      message: 'Translation revision submitted for review successfully.',
      data: result,
    });
  } catch (error) {
    if (error instanceof HymnRevisionError) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// ======================================================
// APPROVE TRANSLATION REVISION
// ======================================================

export async function approveTranslationRevision(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const paramsValidation = getRevisionParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid revision information.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyValidation = reviewRevisionSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid review information.',
        errors: bodyValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await approveTranslationRevisionService(
      paramsValidation.data.translationId,
      paramsValidation.data.revisionId,
      req.user.id,
      bodyValidation.data.reviewNotes,
    );

    res.status(200).json({
      success: true,
      message: 'Translation revision approved successfully.',
      data: result,
    });
  } catch (error) {
    if (error instanceof HymnRevisionError) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// ======================================================
// REJECT TRANSLATION REVISION
// ======================================================

export async function rejectTranslationRevision(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const paramsValidation = getRevisionParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid revision information.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyValidation = reviewRevisionSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid review information.',
        errors: bodyValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await rejectTranslationRevisionService(
      paramsValidation.data.translationId,
      paramsValidation.data.revisionId,
      req.user.id,
      bodyValidation.data.reviewNotes,
    );

    res.status(200).json({
      success: true,
      message: 'Translation revision rejected successfully.',
      data: result,
    });
  } catch (error) {
    if (error instanceof HymnRevisionError) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// ======================================================
// GET TRANSLATION REVISION HISTORY
// ======================================================

export async function getTranslationRevisionHistoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const params = getTranslationParamsSchema.safeParse(req.params);

    if (!params.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid translation ID.',
        errors: params.error.flatten().fieldErrors,
      });
      return;
    }

    const revisions = await getTranslationRevisionHistory(
      params.data.translationId,
      req.user.id,
    );

    res.status(200).json({
      success: true,
      data: revisions,
    });
  } catch (error) {
    if (error instanceof HymnRevisionError) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// ======================================================
// LIST ADMIN HYMNS
// ======================================================

export async function listAdminHymnsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const validation = listAdminHymnsQuerySchema.safeParse(req.query);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid hymn listing parameters.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const allowedRoles = [
      'SUPER_ADMIN',
      'ADMIN',
      'LANGUAGE_ADMIN',
      'MINOR_ADMIN',
    ] as const;

    if (
      !allowedRoles.includes(req.user.role as (typeof allowedRoles)[number])
    ) {
      res.status(403).json({
        success: false,
        message: 'You are not authorized to access this resource.',
      });
      return;
    }

    const result = await getAdminHymns(
      req.user.id,
      req.user.role as (typeof allowedRoles)[number],
      validation.data,
    );

    res.status(200).json({
      success: true,
      message: 'Hymns retrieved successfully.',
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

// ======================================================
// GET ADMIN HYMN CONTRIBUTIONS
// ======================================================

export async function getHymnContributionsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const allowedRoles = [
      'SUPER_ADMIN',
      'ADMIN',
      'LANGUAGE_ADMIN',
      'MINOR_ADMIN',
    ] as const;

    if (
      !allowedRoles.includes(req.user.role as (typeof allowedRoles)[number])
    ) {
      res.status(403).json({
        success: false,
        message: 'You are not authorized to access this resource.',
      });
      return;
    }

    const data = await getHymnContributions(
      req.user.id,
      req.user.role as HymnContributionRole,
    );

    res.status(200).json({
      success: true,
      message: 'Hymn contributions retrieved successfully.',
      data,
    });
  } catch (error) {
    next(error);
  }
}
// ======================================================
// DELETE HYMN (SOFT DELETE)
// ======================================================

export async function deleteHymnController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const paramsValidation = getHymnParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid hymn ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyValidation = deleteHymnSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid deletion information.',
        errors: bodyValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await deleteHymnService({
      hymnId: paramsValidation.data.hymnId,
      deletedBy: req.user.id,
      deletionReason: bodyValidation.data.deletionReason,
    });

    res.status(200).json({
      success: true,
      message: 'Hymn soft-deleted successfully.',
      data: result,
    });
  } catch (error) {
    if (error instanceof HymnRevisionError) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// ======================================================
// RESTORE SOFT-DELETED HYMN
// ======================================================

export async function restoreHymnController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const paramsValidation = getHymnParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid hymn ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await restoreHymnService({
      hymnId: paramsValidation.data.hymnId,
      restoredBy: req.user.id,
    });

    res.status(200).json({
      success: true,
      message: 'Hymn restored successfully.',
      data: result,
    });
  } catch (error) {
    if (error instanceof HymnRevisionError) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// ======================================================
// PERMANENTLY DELETE HYMN
// ======================================================

export async function permanentlyDeleteHymnController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const paramsValidation = getHymnParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid hymn ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await permanentlyDeleteHymnService({
      hymnId: paramsValidation.data.hymnId,
      deletedBy: req.user.id,
    });

    res.status(200).json({
      success: true,
      message: 'Hymn permanently deleted successfully.',
      data: result,
    });
  } catch (error) {
    if (error instanceof HymnRevisionError) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}
