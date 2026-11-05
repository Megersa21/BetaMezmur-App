import type { Request, Response, NextFunction } from 'express';

import {
  createHymnTranslation as createHymnTranslationService,
  HymnRevisionError,
} from '../services/hymn-revision.service.js';

import {
  getHymnLanguageParamsSchema,
  createHymnSchema,
} from '../validators/hymn.validator.js';

import { createTranslationRevision as createTranslationRevisionService } from '../services/hymn-revision.service.js';

import {
  getTranslationParamsSchema,
  createTranslationRevisionSchema,
} from '../validators/hymn.validator.js';
import { submitTranslationRevision as submitTranslationRevisionService } from '../services/hymn-revision.service.js';

import { getRevisionParamsSchema } from '../validators/hymn.validator.js';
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
