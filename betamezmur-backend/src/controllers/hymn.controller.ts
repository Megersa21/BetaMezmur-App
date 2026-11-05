import type { Request, Response, NextFunction } from 'express';

import {
  createHymnTranslation as createHymnTranslationService,
  HymnRevisionError,
} from '../services/hymn-revision.service.js';

import {
  getHymnLanguageParamsSchema,
  createHymnSchema,
} from '../validators/hymn.validator.js';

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
