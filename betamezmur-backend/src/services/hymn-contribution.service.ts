import { pool } from '../config/database.js';

export type HymnContributionRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'LANGUAGE_ADMIN'
  | 'MINOR_ADMIN';

export interface HymnContribution {
  userId: string;
  fullName: string;
  role: HymnContributionRole;
  hymnCount: number;
}

export async function getHymnContributions(
  userId: string,
  userRole: HymnContributionRole,
): Promise<HymnContribution[]> {
  const result = await pool.query<{
    user_id: string;
    full_name: string;
    role: HymnContributionRole;
    hymn_count: number;
  }>(
    `
      WITH scoped_hymns AS (
        SELECT DISTINCT
          hymn.id,
          hymn.created_by
        FROM hymns AS hymn
        WHERE EXISTS (
          SELECT 1
          FROM hymn_translations AS translation
          INNER JOIN languages AS language
            ON language.id = translation.language_id
          WHERE translation.hymn_id = hymn.id
            AND language.is_active = TRUE
            AND (
              -- Super Admin and Admin can see all contributions.
              $2 IN ('SUPER_ADMIN', 'ADMIN')

              -- Language Admin: assigned languages only.
              OR (
                $2 = 'LANGUAGE_ADMIN'
                AND EXISTS (
                  SELECT 1
                  FROM language_admins AS assignment
                  WHERE assignment.user_id = $1
                    AND assignment.language_id = translation.language_id
                )
              )

              -- Minor Admin: assigned category and language only.
              OR (
                $2 = 'MINOR_ADMIN'
                AND EXISTS (
                  SELECT 1
                  FROM minor_admin_categories AS assignment
                  INNER JOIN hymn_categories AS hymn_category
                    ON hymn_category.category_id = assignment.category_id
                    AND hymn_category.hymn_id = hymn.id
                  INNER JOIN categories AS category
                    ON category.id = assignment.category_id
                    AND category.is_active = TRUE
                  WHERE assignment.user_id = $1
                    AND assignment.language_id = translation.language_id
                )
              )
            )
        )
      )
      SELECT
        creator.id AS user_id,
        creator.full_name,
        creator_role.name AS role,
        COUNT(DISTINCT scoped_hymns.id)::int AS hymn_count
      FROM scoped_hymns
      INNER JOIN users AS creator
        ON creator.id = scoped_hymns.created_by
      INNER JOIN roles AS creator_role
        ON creator_role.id = creator.role_id
      WHERE creator_role.name IN (
        'SUPER_ADMIN',
        'ADMIN',
        'LANGUAGE_ADMIN',
        'MINOR_ADMIN'
      )
      GROUP BY
        creator.id,
        creator.full_name,
        creator_role.name
      ORDER BY
        hymn_count DESC,
        creator.full_name ASC
    `,
    [userId, userRole],
  );

  return result.rows.map((row) => ({
    userId: row.user_id,
    fullName: row.full_name,
    role: row.role,
    hymnCount: Number(row.hymn_count),
  }));
}
