import type { Request, Response, NextFunction } from 'express';

import { getActiveLanguages } from '../services/language.service.js';
import { listLanguagesSchema } from '../validators/language.validator.js';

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
