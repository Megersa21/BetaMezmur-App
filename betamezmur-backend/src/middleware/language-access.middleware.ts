import type { Request, Response, NextFunction } from 'express';

import { pool } from '../config/database.js';

export function requireLanguageAccess(paramName = 'languageId') {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Authentication required.',
        });
        return;
      }

      const languageId = req.params[paramName];

      if (typeof languageId !== 'string' || !/^\d+$/.test(languageId)) {
        res.status(400).json({
          success: false,
          message: 'A valid language ID is required.',
        });
        return;
      }

      // Check that the language exists and is active.
      const result = await pool.query(
        `SELECT
           l.id,
           EXISTS (
             SELECT 1
             FROM language_admins la
             WHERE la.user_id = $2
               AND la.language_id = l.id
           ) AS is_assigned
         FROM languages l
         WHERE l.id = $1
           AND l.is_active = TRUE`,
        [languageId, req.user.id],
      );

      if (result.rowCount !== 1) {
        res.status(404).json({
          success: false,
          message: 'Language not found or inactive.',
        });
        return;
      }

      // Super admins can access every active language.
      if (req.user.role === 'SUPER_ADMIN') {
        next();
        return;
      }

      // Language admins can access only assigned languages.
      if (req.user.role === 'LANGUAGE_ADMIN' && result.rows[0].is_assigned) {
        next();
        return;
      }

      res.status(403).json({
        success: false,
        message: 'You are not assigned to manage this language.',
      });
    } catch (error) {
      next(error);
    }
  };
}
