import type { Request, Response } from 'express';
import {
  acceptAdminInvitation,
  createAdminInvitation,
  InvitationError,
} from '../services/admin-invitation.service';
import {
  acceptAdminInvitationSchema,
  createAdminInvitationSchema,
} from '../validators/admin-invitation.validator';

function handleInvitationError(error: unknown, res: Response): void {
  if (error instanceof InvitationError) {
    const statusCode =
      (error as InvitationError & { statusCode?: number }).statusCode ?? 400;

    res.status(statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error('Admin invitation error:', error);

  res.status(500).json({
    success: false,
    message: 'An unexpected error occurred.',
  });
}

export async function createInvitation(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = createAdminInvitationSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid invitation details.',
      errors: validation.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = req.user!;

    const invitation = await createAdminInvitation({
      inviterId: String(user.id),
      inviterRole: user.role,
      email: validation.data.email,
      role: validation.data.role,
      languageId: String(validation.data.languageId),
    });

    res.status(201).json({
      success: true,
      message: 'Admin invitation sent successfully.',
      data: invitation,
    });
  } catch (error) {
    handleInvitationError(error, res);
  }
}

export async function acceptInvitation(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = acceptAdminInvitationSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid invitation acceptance details.',
      errors: validation.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = await acceptAdminInvitation(validation.data);

    res.status(201).json({
      success: true,
      message: 'Invitation accepted. You can now log in.',
      data: user,
    });
  } catch (error) {
    handleInvitationError(error, res);
  }
}
