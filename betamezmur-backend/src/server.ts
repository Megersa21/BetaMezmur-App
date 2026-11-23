import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.routes.js';
import languageRoutes from './routes/language.routes.js';
import hymnRoutes from './routes/hymn.routes.js';
import categoryRoutes from './routes/category.routes.js';
import hymnCategoryRoutes from './routes/hymn-category.routes.js';
import { handleAuthError } from './controllers/auth.controller.js';
import anonymousRoutes from './routes/anonymous.routes.js';
import adminInvitationRoutes from './routes/admin-invitation.routes.js';
import { pool } from './config/database.js';
import userManagementRoutes from './routes/user-management.routes.js';
import syncRoutes from './routes/sync.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import auditLogRoutes from './routes/audit-log.routes.js';

dotenv.config();
const app = express();

const PORT = Number(process.env.PORT) || 5000;

const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

// Security middleware
app.use(helmet());

// Frontend communication
app.use(
  cors({
    origin: [clientUrl, 'http://localhost:8080', 'http://127.0.0.1:8080'],
    credentials: true,
  }),
);

// Request parsing
app.use(express.json());
app.use(cookieParser());

app.use('/api/admin/invitations', adminInvitationRoutes);
app.use('/api/admin/users', userManagementRoutes);
app.use('/api/admin/audit-logs', auditLogRoutes);

// API and database health check
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');

    res.status(200).json({
      success: true,
      message: 'BetaMezmur API and database are healthy.',
      services: {
        api: 'available',
        database: 'connected',
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Health check database error:', error);

    res.status(503).json({
      success: false,
      message: 'Database connection is unavailable.',
      services: {
        api: 'available',
        database: 'disconnected',
      },
      timestamp: new Date().toISOString(),
    });
  }
});

// Authentication routes
app.use('/api/auth', authRoutes);
app.use('/api/anonymous', anonymousRoutes);
// Language routes
app.use('/api/languages', languageRoutes);

// Hymn routes
app.use('/api/hymns', hymnCategoryRoutes);
app.use('/api/hymns', hymnRoutes);

// Category routes
app.use('/api/categories', categoryRoutes);
// Offline-first content synchronization
app.use('/api/sync', syncRoutes);

// In-app notifications
app.use('/api/notifications', notificationRoutes);

// User and administrative settings
app.use('/api/settings', settingsRoutes);

// Authentication and application error handler
app.use(handleAuthError);

// Final global error handler
app.use(
  (error: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    console.error('Unhandled API error:', error);

    if (res.headersSent) {
      return;
    }

    res.status(500).json({
      success: false,
      message:
        process.env.NODE_ENV === 'production'
          ? 'Internal server error.'
          : error instanceof Error
            ? error.message
            : 'An unexpected error occurred.',
    });
  },
);

// Start server
app.listen(PORT, () => {
  console.log(`BetaMezmur API running on port ${PORT}`);
});
