import type { NextFunction, Request, Response } from 'express';
import type { ServerConfig } from '../config/env.js';

export function securityHeadersMiddleware(config: ServerConfig) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const csp = [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      `connect-src 'self' ${config.clientOrigin}`,
      "font-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'"
    ].join('; ');

    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

    if (config.isProduction) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  };
}

export function csrfOriginGuard(allowedOrigin: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }

    const origin = req.headers.origin;
    const host = req.headers.host;
    const sameOriginHttps = host ? `https://${host}` : null;
    const sameOriginHttp = host ? `http://${host}` : null;

    if (
      origin &&
      origin !== allowedOrigin &&
      origin !== sameOriginHttps &&
      origin !== sameOriginHttp
    ) {
      res.status(403).json({ error: 'Forbidden: cross-origin request blocked by CSRF policy' });
      return;
    }

    next();
  };
}
