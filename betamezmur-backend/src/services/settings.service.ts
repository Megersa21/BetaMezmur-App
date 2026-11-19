import type { Pool, PoolClient } from 'pg';
import { pool } from '../config/database.js';

export interface UserSettings {
  userId: string;
  interfaceLanguage: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  theme: string;
  preferences: Record<string, unknown>;
  updatedAt: Date;
}

export interface UpdateUserSettingsInput {
  interfaceLanguage?: string;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  theme?: string;
  preferences?: Record<string, unknown>;
}

type Queryable = Pool | PoolClient;

export async function getUserSettings(
  userId: string,
  db: Queryable = pool,
): Promise<UserSettings> {
  const result = await db.query<{
    user_id: string;
    interface_language: string;
    email_notifications: boolean;
    push_notifications: boolean;
    theme: string;
    preferences: Record<string, unknown>;
    updated_at: Date;
  }>(
    `
      INSERT INTO user_settings (user_id)
      VALUES ($1::BIGINT)
      ON CONFLICT (user_id) DO UPDATE
        SET user_id = EXCLUDED.user_id
      RETURNING
        user_id::TEXT AS user_id,
        interface_language,
        email_notifications,
        push_notifications,
        theme,
        preferences,
        updated_at
    `,
    [userId],
  );

  const row = result.rows[0];

  return {
    userId: row.user_id,
    interfaceLanguage: row.interface_language,
    emailNotifications: row.email_notifications,
    pushNotifications: row.push_notifications,
    theme: row.theme,
    preferences: row.preferences ?? {},
    updatedAt: row.updated_at,
  };
}

export async function updateUserSettings(
  userId: string,
  input: UpdateUserSettingsInput,
  db: Queryable = pool,
): Promise<UserSettings> {
  const result = await db.query<{
    user_id: string;
    interface_language: string;
    email_notifications: boolean;
    push_notifications: boolean;
    theme: string;
    preferences: Record<string, unknown>;
    updated_at: Date;
  }>(
    `
      INSERT INTO user_settings (
        user_id,
        interface_language,
        email_notifications,
        push_notifications,
        theme,
        preferences,
        updated_at
      )
      VALUES (
        $1::BIGINT,
        COALESCE($2, 'en'),
        COALESCE($3, TRUE),
        COALESCE($4, TRUE),
        COALESCE($5, 'light'),
        COALESCE($6::JSONB, '{}'::JSONB),
        NOW()
      )
      ON CONFLICT (user_id) DO UPDATE
        SET
          interface_language = COALESCE($2, user_settings.interface_language),
          email_notifications = COALESCE($3, user_settings.email_notifications),
          push_notifications = COALESCE($4, user_settings.push_notifications),
          theme = COALESCE($5, user_settings.theme),
          preferences = CASE
            WHEN $6::JSONB IS NOT NULL THEN user_settings.preferences || $6::JSONB
            ELSE user_settings.preferences
          END,
          updated_at = NOW()
      RETURNING
        user_id::TEXT AS user_id,
        interface_language,
        email_notifications,
        push_notifications,
        theme,
        preferences,
        updated_at
    `,
    [
      userId,
      input.interfaceLanguage ?? null,
      input.emailNotifications ?? null,
      input.pushNotifications ?? null,
      input.theme ?? null,
      input.preferences ? JSON.stringify(input.preferences) : null,
    ],
  );

  const row = result.rows[0];

  return {
    userId: row.user_id,
    interfaceLanguage: row.interface_language,
    emailNotifications: row.email_notifications,
    pushNotifications: row.push_notifications,
    theme: row.theme,
    preferences: row.preferences ?? {},
    updatedAt: row.updated_at,
  };
}
