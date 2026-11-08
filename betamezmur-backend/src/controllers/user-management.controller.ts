import type { NextFunction, Request, Response } from 'express';

import { listUsers } from '../services/user-management.service.js';
import { listUsersSchema } from '../validators/user-management.validator.js';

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
