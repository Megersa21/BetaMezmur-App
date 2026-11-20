import type { PoolClient } from 'pg';

import { pool } from '../config/database.js';

import type { ListAuditLogsQuery } from '../validators/audit-log.validator.js';

// ======================================================
// AUDIT TYPES
// ======================================================

export type AuditAction =
  | 'USER_APPROVED'
  | 'USER_ROLE_CHANGED'
  | 'USER_SUSPENDED'
  | 'USER_REACTIVATED'
  | 'USER_DELETED';

export interface AuditActor {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export interface AuditContext {
  actor: AuditActor;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AuditLogEntry {
  context: AuditContext;
  action: AuditAction;
  target: {
    id: string;
    fullName: string;
    email: string;
  };
  details?: Record<string, unknown>;
}

export interface AuditLogRecord {
  id: string;
  actorUserId: string | null;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: AuditAction;
  targetUserId: string | null;
  targetName: string;
  targetEmail: string;
  details: Record<string, unknown>;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
}

export interface AuditLogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AuditLogListResult {
  logs: AuditLogRecord[];
  pagination: AuditLogPagination;
}

// ======================================================
// WRITE AUDIT LOG
// ======================================================

/**
 * Inserts an audit record using the caller's existing transaction.
 * The caller is responsible for committing or rolling back.
 */
export async function writeAuditLog(
  client: PoolClient,
  entry: AuditLogEntry,
): Promise<void> {
  const { actor } = entry.context;

  await client.query(
    `INSERT INTO audit_logs (
       actor_user_id,
       actor_name,
       actor_email,
       actor_role,
       action,
       target_user_id,
       target_name,
       target_email,
       details,
       ip_address,
       user_agent
     )
     VALUES (
       $1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11
     )`,
    [
      actor.id,
      actor.fullName,
      actor.email,
      actor.role,
      entry.action,
      entry.target.id,
      entry.target.fullName,
      entry.target.email,
      JSON.stringify(entry.details ?? {}),
      entry.context.ipAddress,
      entry.context.userAgent,
    ],
  );
}

// ======================================================
// LIST AUDIT LOGS
// ======================================================

export async function listAuditLogs(
  filters: ListAuditLogsQuery,
): Promise<AuditLogListResult> {
  const { page, limit, action, search, from, to } = filters;

  const conditions: string[] = [];
  const values: unknown[] = [];

  function addCondition(sql: string, value: unknown): void {
    values.push(value);
    conditions.push(sql.replace('?', `$${values.length}`));
  }

  if (action) {
    addCondition('action = ?', action);
  }

  if (search) {
    addCondition(
      `(
        actor_name ILIKE '%' || ? || '%'
        OR actor_email ILIKE '%' || ? || '%'
        OR target_name ILIKE '%' || ? || '%'
        OR target_email ILIKE '%' || ? || '%'
      )`,
      search,
    );

    // The search placeholder is shared by all four comparisons.
    const placeholder = `$${values.length}`;
    conditions[conditions.length - 1] = `(
      actor_name ILIKE '%' || ${placeholder} || '%'
      OR actor_email ILIKE '%' || ${placeholder} || '%'
      OR target_name ILIKE '%' || ${placeholder} || '%'
      OR target_email ILIKE '%' || ${placeholder} || '%'
    )`;
  }

  if (from) {
    addCondition('created_at >= ?::date', from);
  }

  if (to) {
    addCondition("created_at < (?::date + INTERVAL '1 day')", to);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM audit_logs
     ${whereClause}`,
    values,
  );

  const total = Number(countResult.rows[0]?.total ?? 0);
  const offset = (page - 1) * limit;

  const dataValues = [...values, limit, offset];
  const limitPosition = dataValues.length - 1;
  const offsetPosition = dataValues.length;

  const logsResult = await pool.query<AuditLogRecord>(
    `SELECT
       id::text AS id,
       actor_user_id::text AS "actorUserId",
       actor_name AS "actorName",
       actor_email AS "actorEmail",
       actor_role AS "actorRole",
       action,
       target_user_id::text AS "targetUserId",
       target_name AS "targetName",
       target_email AS "targetEmail",
       details,
       host(ip_address) AS "ipAddress",
       user_agent AS "userAgent",
       created_at AS "createdAt"
     FROM audit_logs
     ${whereClause}
     ORDER BY created_at DESC, id DESC
     LIMIT $${limitPosition}
     OFFSET $${offsetPosition}`,
    dataValues,
  );

  return {
    logs: logsResult.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
