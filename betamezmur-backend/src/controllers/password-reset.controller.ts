import type { Request, Response, NextFunction } from 'express';

import {
  requestPasswordReset,
  resetUserPassword,
} from '../services/password-reset.service.js';

import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/auth.validator.js';

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = forgotPasswordSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed.',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    await requestPasswordReset(validation.data.email);

    res.status(200).json({
      success: true,
      message:
        'If an account exists with that email, a password-reset link will be sent.',
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = resetPasswordSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed.',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    await resetUserPassword(validation.data.token, validation.data.password);

    res.status(200).json({
      success: true,
      message:
        'Password reset successful. Please log in with your new password.',
    });
  } catch (error) {
    next(error);
  }
}
