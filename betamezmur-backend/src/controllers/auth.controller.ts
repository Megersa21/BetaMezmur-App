import type { Request, Response, NextFunction } from 'express';

import {
  AuthError,
  registerUser,
  registerMobileUser,
  registerAdminApplicant,
  loginUser,
  loginMobileUser,
  resetMobileUserPassword,
  updateMobileUserProfile,
  refreshUserSession,
  logoutUser,
} from '../services/auth.service.js';

import {
  registerSchema,
  mobileRegisterSchema,
  loginSchema,
  mobileLoginSchema,
  mobilePasswordResetSchema,
  mobileProfileUpdateSchema,
  refreshSchema,
  logoutSchema,
} from '../validators/auth.validator.js';

import {
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_OPTIONS,
  REFRESH_COOKIE_CLEAR_OPTIONS,
} from '../config/auth-cookie.js';

// ============================================================
// EXISTING REGISTRATION
// ============================================================

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = registerSchema.safeParse(req.body);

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

    const result = await registerUser({
      ...validation.data,
      userAgent: req.get('user-agent') || undefined,
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================
// MOBILE REGISTRATION
// Full name, phone and password required.
// Email is optional.
// ============================================================

export async function mobileRegister(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = mobileRegisterSchema.safeParse(req.body);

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

    const result = await registerMobileUser({
      ...validation.data,
      userAgent: req.get('user-agent') || undefined,
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================
// ADMIN APPLICANT REGISTRATION
// Email remains required.
// ============================================================

export async function adminRegister(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = registerSchema.safeParse(req.body);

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

    const result = await registerAdminApplicant(validation.data);

    res.status(201).json({
      success: true,
      message:
        'Registration submitted successfully. Your account is awaiting Super Admin approval.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================
// EXISTING EMAIL LOGIN
// ============================================================

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = loginSchema.safeParse(req.body);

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

    const result = await loginUser({
      ...validation.data,
      userAgent: req.get('user-agent') || undefined,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================
// MOBILE LOGIN
// Phone number and password only.
// ============================================================

export async function mobileLogin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = mobileLoginSchema.safeParse(req.body);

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

    const result = await loginMobileUser({
      ...validation.data,
      userAgent: req.get('user-agent') || undefined,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================
// MOBILE PASSWORD RECOVERY
// Full name and existing phone number; no SMS verification.
// ============================================================

export async function mobilePasswordReset(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = mobilePasswordResetSchema.safeParse(req.body);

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

    await resetMobileUserPassword(validation.data);

    res.status(200).json({
      success: true,
      message:
        'Password updated successfully. Please log in with your new password.',
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================
// ADMIN LOGIN
// Email-based admin website login remains unchanged.
// ============================================================

export async function adminLogin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = loginSchema.safeParse(req.body);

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

    const result = await loginUser({
      ...validation.data,
      userAgent: req.get('user-agent') || undefined,
    });

    const allowedAdminRoles = [
      'SUPER_ADMIN',
      'ADMIN',
      'LANGUAGE_ADMIN',
      'MINOR_ADMIN',
    ];

    if (!allowedAdminRoles.includes(result.user.role)) {
      await logoutUser(result.refreshToken);

      res.status(403).json({
        success: false,
        message: 'You do not have permission to access the admin dashboard.',
      });
      return;
    }

    res.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      REFRESH_COOKIE_OPTIONS,
    );

    res.status(200).json({
      success: true,
      message: 'Admin login successful.',
      data: {
        accessToken: result.accessToken,
        tokenType: result.tokenType,
        expiresIn: result.expiresIn,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================
// REFRESH SESSION
// Supports browser cookies and mobile refresh tokens.
// ============================================================

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME];

    let refreshToken: string;
    let isBrowserSession = false;

    if (typeof cookieToken === 'string' && cookieToken) {
      refreshToken = cookieToken;
      isBrowserSession = true;
    } else {
      const validation = refreshSchema.safeParse(req.body);

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'A refresh token is required.',
        });
        return;
      }

      refreshToken = validation.data.refreshToken;
    }

    const result = await refreshUserSession(
      refreshToken,
      req.get('user-agent') || undefined,
    );

    if (isBrowserSession) {
      res.cookie(
        REFRESH_COOKIE_NAME,
        result.refreshToken,
        REFRESH_COOKIE_OPTIONS,
      );

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully.',
        data: {
          accessToken: result.accessToken,
          tokenType: result.tokenType,
          expiresIn: result.expiresIn,
          user: result.user,
        },
      });

      return;
    }

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully.',
      data: result,
    });
  } catch (error) {
    if (
      error instanceof AuthError &&
      (error.statusCode === 401 || error.statusCode === 403) &&
      req.cookies?.[REFRESH_COOKIE_NAME]
    ) {
      res.clearCookie(REFRESH_COOKIE_NAME, REFRESH_COOKIE_CLEAR_OPTIONS);
    }

    next(error);
  }
}

// ============================================================
// LOGOUT
// ============================================================

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME];

    let refreshToken: string;
    let isBrowserSession = false;

    if (typeof cookieToken === 'string' && cookieToken) {
      refreshToken = cookieToken;
      isBrowserSession = true;
    } else {
      const validation = logoutSchema.safeParse(req.body);

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'A refresh token is required.',
        });
        return;
      }

      refreshToken = validation.data.refreshToken;
    }

    await logoutUser(refreshToken);

    if (isBrowserSession) {
      res.clearCookie(REFRESH_COOKIE_NAME, REFRESH_COOKIE_CLEAR_OPTIONS);
    }

    res.status(200).json({
      success: true,
      message: 'Logout successful.',
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================
// AUTH ERROR HANDLER
// ============================================================

export function handleAuthError(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (error instanceof AuthError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });

    return;
  }

  next(error);
}

// ============================================================
// CURRENT USER PROFILE
// ============================================================

export function me(req: Request, res: Response): void {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });

    return;
  }

  res.status(200).json({
    success: true,
    message: 'User profile retrieved successfully.',
    data: {
      user: req.user,
    },
  });
}
export const updateMobileProfile = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication is required.',
      });
      return;
    }

    const validation = mobileProfileUpdateSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message:
          validation.error.issues[0]?.message ?? 'Invalid profile information.',
      });
      return;
    }

    const user = await updateMobileUserProfile(req.user.id, validation.data);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error('Mobile profile update error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to update profile. Please try again.',
    });
  }
};
