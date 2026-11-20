import type { NextFunction, Request, Response } from 'express';

import {
  listUsers,
  approvePendingUser,
  updateUserRole,
  suspendUser,
  reactivateUser,
  deleteUser,
} from '../services/user-management.service.js';

import type { AuditContext } from '../services/audit-log.service.js';

import {
  listUsersSchema,
  getUserParamsSchema,
  approveUserSchema,
  updateUserRoleSchema,
} from '../validators/user-management.validator.js';

// ======================================================
// AUTHENTICATED AUDIT CONTEXT
// ======================================================

function getAuditContext(req: Request): AuditContext | null {
  if (!req.user) {
    return null;
  }

  return {
    actor: {
      id: req.user.id,
      fullName: req.user.fullName,
      email: req.user.email,
      role: req.user.role,
    },
    ipAddress: req.ip || null,
    userAgent: req.get('user-agent') || null,
  };
}

// ======================================================
// LIST USERS
// ======================================================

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

// ======================================================
// APPROVE PENDING USER
// ======================================================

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

    const auditContext = getAuditContext(req);

    if (!auditContext) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    await approvePendingUser({
      userId: paramsValidation.data.id,
      ...bodyValidation.data,
      auditContext,
    });

    res.status(200).json({
      success: true,
      message: 'User approved successfully.',
    });
  } catch (error) {
    next(error);
  }
}

// ======================================================
// CHANGE USER ROLE AND ASSIGNMENTS
// ======================================================

export async function changeUserRole(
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

    const bodyValidation = updateUserRoleSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid role or assignment details.',
        errors: bodyValidation.error.flatten().fieldErrors,
      });
      return;
    }

    const auditContext = getAuditContext(req);

    if (!auditContext) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    await updateUserRole({
      userId: paramsValidation.data.id,
      ...bodyValidation.data,
      auditContext,
    });

    res.status(200).json({
      success: true,
      message: 'User role and assignments updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}

// ======================================================
// SUSPEND USER
// ======================================================

export async function suspendManagedUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = getUserParamsSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const auditContext = getAuditContext(req);

    if (!auditContext) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    await suspendUser(validation.data.id, auditContext);

    res.status(200).json({
      success: true,
      message: 'User suspended successfully.',
    });
  } catch (error) {
    next(error);
  }
}

// ======================================================
// REACTIVATE USER
// ======================================================

export async function reactivateManagedUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = getUserParamsSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const auditContext = getAuditContext(req);

    if (!auditContext) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    await reactivateUser(validation.data.id, auditContext);

    res.status(200).json({
      success: true,
      message: 'User reactivated successfully.',
    });
  } catch (error) {
    next(error);
  }
}

// ======================================================
// DELETE USER
// ======================================================

export async function deleteManagedUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = getUserParamsSchema.safeParse(req.params);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const auditContext = getAuditContext(req);

    if (!auditContext) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    await deleteUser(validation.data.id, auditContext);

    res.status(200).json({
      success: true,
      message: 'User deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
