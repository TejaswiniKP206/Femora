import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import routes from './routes/index.js';
import demoRoutes from './routes/demo.js';
import { apiLimiter } from './middleware/rateLimits.js';
import { csrfProtection } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  if (env.isProd) app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        // Non-browser clients (no Origin) are allowed; browsers must be on the allow-list.
        if (!origin || env.clientOrigins.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'X-Requested-With'],
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());

  // Intentionally no request logging of bodies/queries (health data).
  app.get('/api/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok', db: mongoose.connection.readyState === 1 ? 'up' : 'down' } });
  });

  // Read-only demo fixtures: isolated from authentication and from user data.
  app.use('/api/demo', apiLimiter, csrfProtection, demoRoutes);
  app.use('/api', apiLimiter, csrfProtection, routes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
