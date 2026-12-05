import crypto from 'node:crypto';
import 'dotenv/config';

export interface ServerConfig {
  port: number;
  clientOrigin: string;
  sessionSecret: string;
  isProduction: boolean;
}

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

export function loadEnv(): ServerConfig {
  const rawPort = process.env.PORT ?? '4000';
  const parsedPort = Number.parseInt(rawPort, 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 4000;
  const vercelOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
  const clientOrigin = process.env.CLIENT_ORIGIN ?? vercelOrigin ?? 'http://localhost:5173';
  const sessionSecret = process.env.SESSION_SECRET || EPHEMERAL_SECRET;
  const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

  return { port, clientOrigin, sessionSecret, isProduction };
}
