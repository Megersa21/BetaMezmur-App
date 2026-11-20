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

async function isMinorAdminAssignedToLanguage(
  userId: string,
  languageId: string,
): Promise<boolean> {
  const result = await pool.query(
    `SELECT EXISTS (
       SELECT 1
       FROM minor_admin_categories AS assignment
       INNER JOIN categories AS category
         ON category.id = assignment.category_id
        AND category.is_active = TRUE
       WHERE assignment.user_id = $1
         AND assignment.language_id = $2
     ) AS is_assigned`,
    [userId, languageId],
  );

  return result.rows[0].is_assigned === true;
}

async function canAccessLanguage(
  userId: string,
  role: string,
  languageId: string,
): Promise<boolean> {
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') {
    return true;
  }

  if (role === 'LANGUAGE_ADMIN') {
    return isLanguageAssigned(userId, languageId);
  }

  if (role === 'MINOR_ADMIN') {
    return isMinorAdminAssignedToLanguage(userId, languageId);
  }

  return false;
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

      const allowed = await canAccessLanguage(
        req.user.id,
        req.user.role,
        languageId,
      );

      if (!allowed) {
        res.status(403).json({
          success: false,
          message: 'You are not assigned to manage this language.',
        });
        return;
      }

      next();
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
        `SELECT
           translation.language_id,
           translation.hymn_id
         FROM hymn_translations AS translation
         INNER JOIN languages AS language
           ON language.id = translation.language_id
         INNER JOIN hymns AS hymn
           ON hymn.id = translation.hymn_id
         WHERE translation.id = $1
           AND language.is_active = TRUE
           AND hymn.deleted_at IS NULL`,
        [translationId],
      );

      if (result.rowCount !== 1) {
        res.status(404).json({
          success: false,
          message: 'Hymn translation not found.',
        });
        return;
      }

      const { language_id, hymn_id } = result.rows[0];
      const languageId = String(language_id);

      if (hasGlobalLanguageAccess(req.user.role)) {
        next();
        return;
      }

      if (req.user.role === 'LANGUAGE_ADMIN') {
        const assigned = await isLanguageAssigned(req.user.id, languageId);

        if (assigned) {
          next();
          return;
        }
      }

      if (req.user.role === 'MINOR_ADMIN') {
        const assignmentResult = await pool.query(
          `SELECT EXISTS (
             SELECT 1
             FROM minor_admin_categories AS assignment
             INNER JOIN hymn_categories AS hymn_category
               ON hymn_category.category_id = assignment.category_id
              AND hymn_category.hymn_id = $3
             INNER JOIN categories AS category
               ON category.id = assignment.category_id
              AND category.is_active = TRUE
             WHERE assignment.user_id = $1
               AND assignment.language_id = $2
           ) AS is_assigned`,
          [req.user.id, languageId, hymn_id],
        );

        if (assignmentResult.rows[0].is_assigned === true) {
          next();
          return;
        }
      }

      res.status(403).json({
        success: false,
        message: 'You are not assigned to manage this hymn translation.',
      });
    } catch (error) {
      next(error);
    }
  };
}
