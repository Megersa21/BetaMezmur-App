import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from 'express';

import {
  getContentSnapshot,
  getContentChanges,
} from '../services/content-sync.service.js';

const router = Router();

/**
 * GET /api/sync
 *
 * Without cursor: returns the initial content snapshot.
 * With cursor: returns incremental changes.
 */
router.get(
  '/',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const cursor = req.query.cursor;

      if (cursor === undefined) {
        const snapshot = await getContentSnapshot();
        res.status(200).json(snapshot);
        return;
      }

      if (typeof cursor !== 'string' || !/^(0|[1-9]\d*)$/.test(cursor)) {
        res.status(400).json({
          success: false,
          message: 'A valid synchronization cursor is required.',
        });
        return;
      }

      const changes = await getContentChanges(cursor);

      res.status(200).json(changes);
    } catch (error) {
      next(error);
    }
  },
);

export default router;
