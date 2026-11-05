import type { Request, Response, NextFunction } from 'express';

export type UserRole =
  | 'SUPER_ADMIN'
  | 'LANGUAGE_ADMIN'
  | 'MINOR_ADMIN'
  | 'ORDINARY_USER';

const ADMIN_ROLES: UserRole[] = [
  'SUPER_ADMIN',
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

    const userRole = req.user.role as UserRole;

    // Super admins can access all administrative operations.
    const isSuperAdminAccess =
      userRole === 'SUPER_ADMIN' &&
      allowedRoles.some((role) => ADMIN_ROLES.includes(role));

    // Check the explicitly permitted roles.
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
