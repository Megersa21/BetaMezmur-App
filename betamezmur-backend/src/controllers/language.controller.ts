import type { Request, Response, NextFunction } from 'express';

import {
  getActiveLanguages,
  getAllLanguages,
  getActiveLanguageById,
  createLanguage as createLanguageService,
  updateLanguageById as updateLanguageService,
  updateLanguageStatusById as updateLanguageStatusService,
} from '../services/language.service.js';

import {
  listLanguagesSchema,
  getLanguageParamsSchema,
  createLanguageSchema,
  updateLanguageSchema,
  updateLanguageStatusSchema,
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

export async function listAllLanguages(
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

    const result = await getAllLanguages(validation.data);

    res.status(200).json({
      success: true,
      message: 'All languages retrieved successfully.',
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

export async function createLanguage(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = createLanguageSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language information.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const language = await createLanguageService(validation.data);

    res.status(201).json({
      success: true,
      message: 'Language created successfully.',
      data: language,
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      res.status(409).json({
        success: false,
        message: 'A language with this code already exists.',
      });
      return;
    }

    next(error);
  }
}

export async function updateLanguage(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidation = getLanguageParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyValidation = updateLanguageSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language information.',
        errors: bodyValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const language = await updateLanguageService(
      paramsValidation.data.id,
      bodyValidation.data,
    );

    if (!language) {
      res.status(404).json({
        success: false,
        message: 'Language not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Language updated successfully.',
      data: language,
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      res.status(409).json({
        success: false,
        message: 'A language with this code already exists.',
      });
      return;
    }

    next(error);
  }
}

export async function updateLanguageStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidation = getLanguageParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyValidation = updateLanguageStatusSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid language status.',
        errors: bodyValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const language = await updateLanguageStatusService(
      paramsValidation.data.id,
      bodyValidation.data,
    );

    if (!language) {
      res.status(404).json({
        success: false,
        message: 'Language not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: language.isActive
        ? 'Language activated successfully.'
        : 'Language deactivated successfully.',
      data: language,
    });
  } catch (error) {
    next(error);
  }
}
