import type { Request, Response, NextFunction } from 'express';

import {
  getActiveLanguages,
  getActiveLanguageById,
} from '../services/language.service.js';

import {
  listLanguagesSchema,
  getLanguageParamsSchema,
} from '../validators/language.validator.js';

export async function listLanguages(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = listLanguagesSchema.safeParse(req.query);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await getActiveLanguages(validation.data);

    res.status(200).json({
      success: true,
      message: 'Languages retrieved successfully.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getLanguageById(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = getLanguageParamsSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language ID.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const language = await getActiveLanguageById(validation.data.id);

    if (!language) {
      res.status(404).json({
        success: false,
        message: 'Language not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Language retrieved successfully.',
      data: language,
    });
  } catch (error) {
    next(error);
  }
}
