import type { Request, Response, NextFunction } from 'express';

import {
  AuthError,
  registerUser,
  loginUser,
  refreshUserSession,
  logoutUser,
} from '../services/auth.service.js';

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { fullName, email, password } = req.body;

    const result = await registerUser({
      fullName,
      email,
      password,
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

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email, password } = req.body;

    const result = await loginUser({
      email,
      password,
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

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { refreshToken } = req.body;

    if (typeof refreshToken !== 'string' || !refreshToken.trim()) {
      res.status(400).json({
        success: false,
        message: 'A refresh token is required.',
      });
      return;
    }

    const result = await refreshUserSession(
      refreshToken,
      req.get('user-agent') || undefined,
    );

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { refreshToken } = req.body;

    if (typeof refreshToken !== 'string' || !refreshToken.trim()) {
      res.status(400).json({
        success: false,
        message: 'A refresh token is required.',
      });
      return;
    }

    await logoutUser(refreshToken);

    res.status(200).json({
      success: true,
      message: 'Logout successful.',
    });
  } catch (error) {
    next(error);
  }
}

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
