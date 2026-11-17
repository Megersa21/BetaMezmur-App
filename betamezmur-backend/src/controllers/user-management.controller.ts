import type { NextFunction, Request, Response } from 'express';

import {
  listUsers,
  approvePendingUser,
} from '../services/user-management.service.js';

import {
  listUsersSchema,
  getUserParamsSchema,
  approveUserSchema,
} from '../validators/user-management.validator.js';

export async function getUsers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = listUsersSchema.safeParse(req.query);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid user management filters.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await listUsers(validation.data);

    res.status(200).json({
      success: true,
      message: 'Users retrieved successfully.',
      data: result.users,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

export async function approveUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidation = getUserParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
        errors: paramsValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyValidation = approveUserSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid approval details.',
        errors: bodyValidation.error.flatten().fieldErrors,
      });
      return;
    }

    await approvePendingUser({
      userId: paramsValidation.data.id,
      ...bodyValidation.data,
    });

    res.status(200).json({
      success: true,
      message: 'User approved successfully.',
    });
  } catch (error) {
    next(error);
  }
}
