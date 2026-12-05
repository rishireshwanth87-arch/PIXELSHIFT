import { Router, type Request, type Response } from 'express';
import { SCHEMA_VERSION } from '@pixelshift/shared';

export const healthRouter = Router();

healthRouter.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'pixelshift-server',
    schemaVersion: SCHEMA_VERSION,
    timestamp: new Date().toISOString()
  });
});
