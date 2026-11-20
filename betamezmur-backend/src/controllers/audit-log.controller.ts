import type { NextFunction, Request, Response } from 'express';

import { listAuditLogs } from '../services/audit-log.service.js';

import { listAuditLogsSchema } from '../validators/audit-log.validator.js';

export async function getAuditLogs(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = listAuditLogsSchema.safeParse(req.query);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid audit log filters.',
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await listAuditLogs(validation.data);

    res.status(200).json({
      success: true,
      message: 'Audit logs retrieved successfully.',
      data: result.logs,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}
