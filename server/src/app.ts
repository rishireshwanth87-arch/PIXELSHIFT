import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { loadEnv } from './config/env.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { csrfOriginGuard, securityHeadersMiddleware } from './middleware/security.js';
import { authRouter } from './routes/auth.js';
import { documentsRouter, projectsRouter } from './routes/documents.js';
import { healthRouter } from './routes/health.js';

export function createApp() {
  const app = express();
  const config = loadEnv();

  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware(config));

  app.use(
    cors({
      origin: config.clientOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS']
    })
  );

  app.use(csrfOriginGuard(config.clientOrigin));

  app.use(
    '/api',
    createRateLimiter({
      windowMs: 60 * 1000,
      maxRequests: 120,
      message: 'Rate limit exceeded. Please slow down.'
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/documents', documentsRouter);
  app.use('/api/projects', projectsRouter);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  });

  return app;
}

export default createApp();
