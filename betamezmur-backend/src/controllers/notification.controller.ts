import type { Request, Response, NextFunction } from 'express';
import {
  getUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../services/notification.service.js';

export async function listNotificationsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const unreadOnly = req.query.unreadOnly === 'true';

    const result = await getUserNotifications(req.user.id, {
      page,
      limit,
      unreadOnly,
    });

    res.status(200).json({
      success: true,
      message: 'Notifications retrieved successfully.',
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

export async function getUnreadNotificationCountController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const count = await getUnreadNotificationCount(req.user.id);

    res.status(200).json({
      success: true,
      data: { unreadCount: count },
    });
  } catch (error) {
    next(error);
  }
}

export async function markNotificationAsReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const rawId = req.params.id;
    const notificationId = typeof rawId === 'string' ? rawId : '';

    if (!notificationId || !/^[1-9]\d*$/.test(notificationId)) {
      res.status(400).json({
        success: false,
        message: 'A valid notification ID is required.',
      });
      return;
    }

    const updated = await markNotificationAsRead(req.user.id, notificationId);

    res.status(200).json({
      success: true,
      message: updated
        ? 'Notification marked as read.'
        : 'Notification was already marked as read or not found.',
      data: { updated },
    });
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsAsReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    const count = await markAllNotificationsAsRead(req.user.id);

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      data: { markedCount: count },
    });
  } catch (error) {
    next(error);
  }
}
