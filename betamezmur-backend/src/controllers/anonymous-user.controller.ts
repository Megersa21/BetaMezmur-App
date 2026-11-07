import type { Request, Response } from 'express';
import { registerAnonymousUser } from '../services/anonymous-user.service.js';

export async function registerAnonymousUserController(
  _req: Request,
  res: Response,
): Promise<void> {
  const user = await registerAnonymousUser();

  res.status(201).json({
    success: true,
    message: 'Anonymous registration completed successfully.',
    data: {
      anonymousId: user.anonymousId,
      createdAt: user.createdAt,
    },
  });
}
