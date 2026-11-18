import { pool } from '../config/database.js';

import type {
  ListLanguagesQuery,
  CreateLanguageInput,
  UpdateLanguageInput,
  UpdateLanguageStatusInput,
} from '../validators/language.validator.js';

export interface Language {
  id: string;
  name: string;
  nativeName: string;
  code: string;
  isActive: boolean;
}

export interface PaginatedLanguages {
  data: Language[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

type LanguageRow = {
  id: string;
  name: string;
  native_name: string;
  code: string;
  is_active: boolean;
};

function mapLanguage(row: LanguageRow): Language {
  return {
    id: row.id,
    name: row.name,
    nativeName: row.native_name,
    code: row.code,
    isActive: row.is_active,
  };
}

async function getLanguages(
  query: ListLanguagesQuery,
  activeOnly: boolean,
): Promise<PaginatedLanguages> {
  const { page, limit } = query;
  const offset = (page - 1) * limit;
  const whereClause = activeOnly ? 'WHERE is_active = TRUE' : '';

  const [languagesResult, countResult] = await Promise.all([
    pool.query<LanguageRow>(
      `SELECT
         id,
         name,
         native_name,
         code,
         is_active
       FROM languages
       ${whereClause}
       ORDER BY name ASC, id ASC
       LIMIT $1 OFFSET $2`,
      [limit, offset],
    ),

    pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total
       FROM languages
       ${whereClause}`,
    ),
  ]);

  const totalItems = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.ceil(totalItems / limit);

  return {
    data: languagesResult.rows.map(mapLanguage),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0,
    },
  };
}

export async function getActiveLanguages(
  query: ListLanguagesQuery,
): Promise<PaginatedLanguages> {
  return getLanguages(query, true);
}

export async function getAllLanguages(
  query: ListLanguagesQuery,
): Promise<PaginatedLanguages> {
  return getLanguages(query, false);
}

export async function getActiveLanguageById(
  id: string,
): Promise<Language | null> {
  const result = await pool.query<LanguageRow>(
    `SELECT
       id,
       name,
       native_name,
       code,
       is_active
     FROM languages
     WHERE id = $1
       AND is_active = TRUE
     LIMIT 1`,
    [id],
  );

  const row = result.rows[0];

  return row ? mapLanguage(row) : null;
}

export async function createLanguage(
  input: CreateLanguageInput,
): Promise<Language> {
  const result = await pool.query<LanguageRow>(
    `INSERT INTO languages (
       name,
       native_name,
       code
     )
     VALUES ($1, $2, $3)
     RETURNING
       id,
       name,
       native_name,
       code,
       is_active`,
    [input.name, input.nativeName, input.code],
  );

  const row = result.rows[0];

  if (!row) {
    throw new Error('Language creation failed.');
  }

  return mapLanguage(row);
}

export async function updateLanguageById(
  id: string,
  input: UpdateLanguageInput,
): Promise<Language | null> {
  const result = await pool.query<LanguageRow>(
    `UPDATE languages
     SET
       name = COALESCE($2, name),
       native_name = COALESCE($3, native_name),
       code = COALESCE($4, code),
       updated_at = NOW()
     WHERE id = $1
     RETURNING
       id,
       name,
       native_name,
       code,
       is_active`,
    [id, input.name ?? null, input.nativeName ?? null, input.code ?? null],
  );

  const row = result.rows[0];

  return row ? mapLanguage(row) : null;
}

export async function updateLanguageStatusById(
  id: string,
  input: UpdateLanguageStatusInput,
): Promise<Language | null> {
  const result = await pool.query<LanguageRow>(
    `UPDATE languages
     SET
       is_active = $2,
       updated_at = NOW()
     WHERE id = $1
     RETURNING
       id,
       name,
       native_name,
       code,
       is_active`,
    [id, input.isActive],
  );

  const row = result.rows[0];

  return row ? mapLanguage(row) : null;
}
