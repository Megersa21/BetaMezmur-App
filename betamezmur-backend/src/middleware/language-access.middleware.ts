import type { Request, Response, NextFunction } from 'express';
import { pool } from '../config/database.js';

async function isLanguageAssigned(
  userId: string,
  languageId: string,
): Promise<boolean> {
  const result = await pool.query(
    `SELECT EXISTS (
       SELECT 1
       FROM language_admins
       WHERE user_id = $1
         AND language_id = $2
     ) AS is_assigned`,
    [userId, languageId],
  );

  return result.rows[0].is_assigned === true;
}

function hasGlobalLanguageAccess(role: string): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}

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

      if (typeof languageId !== 'string' || !/^[1-9]\d*$/.test(languageId)) {
        res.status(400).json({
          success: false,
          message: 'A valid language ID is required.',
        });
        return;
      }

      const languageResult = await pool.query(
        `SELECT id
         FROM languages
         WHERE id = $1
           AND is_active = TRUE`,
        [languageId],
      );

      if (languageResult.rowCount !== 1) {
        res.status(404).json({
          success: false,
          message: 'Language not found or inactive.',
        });
        return;
      }

      if (hasGlobalLanguageAccess(req.user.role)) {
        next();
        return;
      }

      const isAssigned = await isLanguageAssigned(req.user.id, languageId);

      if (isAssigned) {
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

export function requireTranslationLanguageAccess(paramName = 'translationId') {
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

      const translationId = req.params[paramName];

      if (
        typeof translationId !== 'string' ||
        !/^[1-9]\d*$/.test(translationId)
      ) {
        res.status(400).json({
          success: false,
          message: 'A valid translation ID is required.',
        });
        return;
      }

      const result = await pool.query(
        `SELECT l.id AS language_id
         FROM hymn_translations ht
         INNER JOIN languages l ON l.id = ht.language_id
         INNER JOIN hymns h ON h.id = ht.hymn_id
         WHERE ht.id = $1
           AND l.is_active = TRUE
           AND h.deleted_at IS NULL`,
        [translationId],
      );

      if (result.rowCount !== 1) {
        res.status(404).json({
          success: false,
          message: 'Hymn translation not found.',
        });
        return;
      }

      if (hasGlobalLanguageAccess(req.user.role)) {
        next();
        return;
      }

      const isAssigned = await isLanguageAssigned(
        req.user.id,
        String(result.rows[0].language_id),
      );

      if (isAssigned) {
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
