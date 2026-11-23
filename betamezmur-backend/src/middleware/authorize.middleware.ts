import type { Request, Response, NextFunction } from 'express';

export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'LANGUAGE_ADMIN'
  | 'MINOR_ADMIN'
  | 'ORDINARY_USER'
  | 'USER';

export type AccountType = 'ADMIN' | 'MOBILE';

const ADMIN_ROLES: UserRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'LANGUAGE_ADMIN',
  'MINOR_ADMIN',
];

export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    // Administrative permissions are only for ADMIN accounts.
    if (req.user.accountType !== 'ADMIN') {
      res.status(403).json({
        success: false,
        message: 'Mobile app accounts cannot access administrative resources.',
      });
      return;
    }

    const userRole = req.user.role as UserRole;

    const isSuperAdminAccess =
      userRole === 'SUPER_ADMIN' &&
      allowedRoles.some((role) => ADMIN_ROLES.includes(role));

    const hasAllowedRole = allowedRoles.includes(userRole);

    if (!hasAllowedRole && !isSuperAdminAccess) {
      res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      });
      return;
    }

    next();
  };
}

export function authorizeAccountType(...allowedTypes: AccountType[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    if (!allowedTypes.includes(req.user.accountType)) {
      res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.',
      });
      return;
    }

    next();
  };
}

export function authorizeMobileUser(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
    return;
  }

  if (req.user.accountType !== 'MOBILE' || req.user.role !== 'USER') {
    res.status(403).json({
      success: false,
      message: 'Mobile app user access required.',
    });
    return;
  }

  next();
}
