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

      if (typeof languageId !== 'string' || !/^[1-9]\d*$/.test(languageId)) {
        res.status(400).json({
          success: false,
          message: 'A valid language ID is required.',
        });
        return;
      }

      const result = await pool.query(
        `
          SELECT
            l.id,
            EXISTS (
              SELECT 1
              FROM language_admins la
              WHERE la.user_id = $2
                AND la.language_id = l.id
            ) AS is_assigned
          FROM languages l
          WHERE l.id = $1
            AND l.is_active = TRUE;
        `,
        [languageId, req.user.id],
      );

      if (result.rowCount !== 1) {
        res.status(404).json({
          success: false,
          message: 'Language not found or inactive.',
        });
        return;
      }

      if (req.user.role === 'SUPER_ADMIN') {
        next();
        return;
      }

      const isAssigned = result.rows[0].is_assigned;

      if (
        (req.user.role === 'LANGUAGE_ADMIN' ||
          req.user.role === 'MINOR_ADMIN') &&
        isAssigned
      ) {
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

// Checks access using the language belonging to an existing translation.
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
        `
          SELECT
            l.id,
            EXISTS (
              SELECT 1
              FROM language_admins la
              WHERE la.user_id = $2
                AND la.language_id = l.id
            ) AS is_assigned
          FROM hymn_translations ht
          INNER JOIN languages l ON l.id = ht.language_id
          INNER JOIN hymns h ON h.id = ht.hymn_id
          WHERE ht.id = $1
            AND l.is_active = TRUE
            AND h.deleted_at IS NULL;
        `,
        [translationId, req.user.id],
      );

      if (result.rowCount !== 1) {
        res.status(404).json({
          success: false,
          message: 'Hymn translation not found.',
        });
        return;
      }

      if (req.user.role === 'SUPER_ADMIN') {
        next();
        return;
      }

      const isAssigned = result.rows[0].is_assigned;

      if (
        (req.user.role === 'LANGUAGE_ADMIN' ||
          req.user.role === 'MINOR_ADMIN') &&
        isAssigned
      ) {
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
