import type { Request, Response, NextFunction } from 'express';
import {
  getUserSettings,
  updateUserSettings,
} from '../services/settings.service.js';

export async function getSettingsController(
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

    const settings = await getUserSettings(req.user.id);

    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSettingsController(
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

    const {
      interfaceLanguage,
      emailNotifications,
      pushNotifications,
      theme,
      preferences,
    } = req.body ?? {};

    const updated = await updateUserSettings(req.user.id, {
      interfaceLanguage:
        typeof interfaceLanguage === 'string' ? interfaceLanguage : undefined,
      emailNotifications:
        typeof emailNotifications === 'boolean'
          ? emailNotifications
          : undefined,
      pushNotifications:
        typeof pushNotifications === 'boolean' ? pushNotifications : undefined,
      theme: typeof theme === 'string' ? theme : undefined,
      preferences:
        typeof preferences === 'object' && preferences !== null
          ? preferences
          : undefined,
    });

    res.status(200).json({
      success: true,
      message: 'Settings updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}
