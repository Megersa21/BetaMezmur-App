import type { Pool, PoolClient } from 'pg';
import { pool } from '../config/database.js';

export type NotificationType =
  | 'REVISION_SUBMITTED'
  | 'REVISION_APPROVED'
  | 'REVISION_REJECTED'
  | 'HYMN_DELETED'
  | 'HYMN_RESTORED'
  | 'ADMIN_INVITATION'
  | 'SYSTEM';

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
}

export interface PaginatedNotifications {
  data: NotificationItem[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    unreadCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface ListNotificationsQuery {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}

type Queryable = Pool | PoolClient;

export async function createNotification(
  input: CreateNotificationInput,
  db: Queryable = pool,
): Promise<NotificationItem> {
  const result = await db.query<{
    id: string;
    user_id: string;
    type: NotificationType;
    title: string;
    message: string;
    metadata: Record<string, unknown>;
    is_read: boolean;
    read_at: Date | null;
    created_at: Date;
  }>(
    `
      INSERT INTO notifications (user_id, type, title, message, metadata)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id::TEXT AS id,
        user_id::TEXT AS user_id,
        type,
        title,
        message,
        metadata,
        is_read,
        read_at,
        created_at
    `,
    [
      input.userId,
      input.type,
      input.title,
      input.message,
      JSON.stringify(input.metadata ?? {}),
    ],
  );

  const row = result.rows[0];

  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    message: row.message,
    metadata: row.metadata,
    isRead: row.is_read,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

export async function getUserNotifications(
  userId: string,
  query: ListNotificationsQuery = {},
  db: Queryable = pool,
): Promise<PaginatedNotifications> {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.floor(query.limit ?? 20)));
  const offset = (page - 1) * limit;

  const conditions = ['user_id = $1::BIGINT'];
  const values: unknown[] = [userId];

  if (query.unreadOnly) {
    conditions.push('is_read = FALSE');
  }

  const whereClause = conditions.join(' AND ');

  const [itemsResult, countResult, unreadCountResult] = await Promise.all([
    db.query<{
      id: string;
      user_id: string;
      type: NotificationType;
      title: string;
      message: string;
      metadata: Record<string, unknown>;
      is_read: boolean;
      read_at: Date | null;
      created_at: Date;
    }>(
      `
        SELECT
          id::TEXT AS id,
          user_id::TEXT AS user_id,
          type,
          title,
          message,
          metadata,
          is_read,
          read_at,
          created_at
        FROM notifications
        WHERE ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}
      `,
      [...values, limit, offset],
    ),

    db.query<{ total: string }>(
      `
        SELECT COUNT(*)::TEXT AS total
        FROM notifications
        WHERE ${whereClause}
      `,
      values,
    ),

    db.query<{ unread: string }>(
      `
        SELECT COUNT(*)::TEXT AS unread
        FROM notifications
        WHERE user_id = $1::BIGINT
          AND is_read = FALSE
      `,
      [userId],
    ),
  ]);

  const totalItems = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.ceil(totalItems / limit);
  const unreadCount = Number(unreadCountResult.rows[0]?.unread ?? 0);

  return {
    data: itemsResult.rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      type: row.type,
      title: row.title,
      message: row.message,
      metadata: row.metadata,
      isRead: row.is_read,
      readAt: row.read_at,
      createdAt: row.created_at,
    })),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      unreadCount,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0,
    },
  };
}

export async function getUnreadNotificationCount(
  userId: string,
  db: Queryable = pool,
): Promise<number> {
  const result = await db.query<{ count: string }>(
    `
      SELECT COUNT(*)::TEXT AS count
      FROM notifications
      WHERE user_id = $1::BIGINT
        AND is_read = FALSE
    `,
    [userId],
  );

  return Number(result.rows[0]?.count ?? 0);
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string,
  db: Queryable = pool,
): Promise<boolean> {
  const result = await db.query(
    `
      UPDATE notifications
      SET is_read = TRUE,
          read_at = NOW()
      WHERE id = $1::BIGINT
        AND user_id = $2::BIGINT
        AND is_read = FALSE
    `,
    [notificationId, userId],
  );

  return (result.rowCount ?? 0) > 0;
}

export async function markAllNotificationsAsRead(
  userId: string,
  db: Queryable = pool,
): Promise<number> {
  const result = await db.query(
    `
      UPDATE notifications
      SET is_read = TRUE,
          read_at = NOW()
      WHERE user_id = $1::BIGINT
        AND is_read = FALSE
    `,
    [userId],
  );

  return result.rowCount ?? 0;
}
