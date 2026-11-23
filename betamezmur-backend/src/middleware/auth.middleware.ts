import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

import { pool } from '../config/database.js';

interface AccessTokenPayload extends jwt.JwtPayload {
  sub: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret || secret.length < 64) {
    throw new Error('JWT_ACCESS_SECRET is missing or invalid.');
  }

  return secret;
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token is missing.',
      });
      return;
    }

    let payload: AccessTokenPayload;

    try {
      const decoded = jwt.verify(token, getJwtSecret(), {
        algorithms: ['HS256'],
      });

      if (
        typeof decoded === 'string' ||
        typeof decoded.sub !== 'string' ||
        !/^\d+$/.test(decoded.sub)
      ) {
        res.status(401).json({
          success: false,
          message: 'Invalid access token.',
        });
        return;
      }

      payload = decoded as AccessTokenPayload;
    } catch {
      res.status(401).json({
        success: false,
        message: 'Invalid or expired access token.',
      });
      return;
    }

    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.account_type,
         u.status,
         r.name AS role
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [payload.sub],
    );

    if (result.rowCount !== 1) {
      res.status(401).json({
        success: false,
        message: 'Account no longer exists.',
      });
      return;
    }

    const user = result.rows[0];

    if (user.status !== 'ACTIVE') {
      res.status(403).json({
        success: false,
        message: 'Your account is not active.',
      });
      return;
    }

    if (!['ADMIN', 'MOBILE'].includes(user.account_type)) {
      res.status(403).json({
        success: false,
        message: 'Invalid account type.',
      });
      return;
    }

    req.user = {
      id: String(user.id),
      fullName: user.full_name,
      email: user.email ?? '',
      role: user.role,
      accountType: user.account_type,
      status: user.status,
    };

    next();
  } catch (error) {
    next(error);
  }
}
