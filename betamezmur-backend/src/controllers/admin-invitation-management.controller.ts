import type { Request, Response } from 'express';

import {
  listAdminInvitations,
  revokeAdminInvitation,
  InvitationManagementError,
} from '../services/admin-invitation-management.service';

import {
  listAdminInvitationsSchema,
  revokeAdminInvitationSchema,
} from '../validators/admin-invitation-management.validator';

type AdminRole = 'SUPER_ADMIN' | 'LANGUAGE_ADMIN' | 'MINOR_ADMIN';

function isAdminRole(role: string): role is AdminRole {
  return (
    role === 'SUPER_ADMIN' ||
    role === 'LANGUAGE_ADMIN' ||
    role === 'MINOR_ADMIN'
  );
}

function handleManagementError(error: unknown, res: Response): void {
  if (error instanceof InvitationManagementError) {
    const statusCode =
      (error as InvitationManagementError & { statusCode?: number })
        .statusCode ?? 400;

    res.status(statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error('Admin invitation management error:', error);

  res.status(500).json({
    success: false,
    message: 'An unexpected error occurred.',
  });
}

export async function getInvitations(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = listAdminInvitationsSchema.safeParse(req.query);

  if (!validation.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid invitation query parameters.',
      errors: validation.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = req.user!;

    if (!isAdminRole(user.role)) {
      res.status(403).json({
        success: false,
        message: 'You are not authorized to manage invitations.',
      });
      return;
    }

    const result = await listAdminInvitations({
      userId: String(user.id),
      userRole: user.role,
      page: validation.data.page,
      limit: validation.data.limit,
      status: validation.data.status,
    });

    res.status(200).json({
      success: true,
      message: 'Admin invitations retrieved successfully.',
      data: result,
    });
  } catch (error) {
    handleManagementError(error, res);
  }
}

export async function revokeInvitation(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = revokeAdminInvitationSchema.safeParse({
    id: req.params.id,
  });

  if (!validation.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid invitation ID.',
      errors: validation.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = req.user!;

    if (!isAdminRole(user.role)) {
      res.status(403).json({
        success: false,
        message: 'You are not authorized to manage invitations.',
      });
      return;
    }

    await revokeAdminInvitation({
      invitationId: String(validation.data.id),
      userId: String(user.id),
      userRole: user.role,
    });

    res.status(200).json({
      success: true,
      message: 'Admin invitation revoked successfully.',
    });
  } catch (error) {
    handleManagementError(error, res);
  }
}
