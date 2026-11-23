import type { Request, Response } from 'express';
import { z } from 'zod';
import { registerAnonymousUser } from '../services/anonymous-user.service.js';

const registrationSchema = z.object({
  anonymousId: z.string().uuid(),
});

export async function registerAnonymousUserController(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = registrationSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      success: false,
      message: 'A valid anonymous ID is required.',
    });
    return;
  }

  const user = await registerAnonymousUser(validation.data.anonymousId);

  res.status(200).json({
    success: true,
    message: 'Anonymous registration completed successfully.',
    data: {
      anonymousId: user.anonymousId,
      createdAt: user.createdAt,
    },
  });
}
