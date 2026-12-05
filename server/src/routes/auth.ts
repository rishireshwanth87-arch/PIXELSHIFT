import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { loadEnv } from '../config/env.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import {
  parseCookieHeader,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken
} from '../security/cryptoAuth.js';
import { authenticateUser, createUser, findUserById } from '../storage/userStore.js';

const SignupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Please enter a valid email address').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include a letter')
    .regex(/[0-9]/, 'Password must include a number'),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Privacy Policy and Terms & Conditions' })
  })
});

const LoginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(128)
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many authentication attempts. Please wait and try again.'
});

export const authRouter = Router();

authRouter.post('/signup', authLimiter, async (req: Request, res: Response) => {
  const parsed = SignupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid signup data'
    });
    return;
  }

  const created = await createUser(parsed.data);
  if (!created.ok) {
    res.status(409).json({ error: created.error });
    return;
  }

  const config = loadEnv();
  const token = signSessionToken(
    { userId: created.user.id, email: created.user.email },
    config.sessionSecret
  );

  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });

  res.status(201).json({ user: created.user });
});

authRouter.post('/login', authLimiter, async (req: Request, res: Response) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid login credentials'
    });
    return;
  }

  const user = await authenticateUser(parsed.data.email, parsed.data.password);
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const config = loadEnv();
  const token = signSessionToken({ userId: user.id, email: user.email }, config.sessionSecret);

  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });

  res.status(200).json({ user });
});

authRouter.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.status(200).json({ ok: true });
});

authRouter.get('/me', async (req: Request, res: Response) => {
  const cookies = parseCookieHeader(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) {
    res.status(200).json({ user: null });
    return;
  }

  const config = loadEnv();
  const payload = verifySessionToken(token, config.sessionSecret);
  if (!payload) {
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.status(200).json({ user: null });
    return;
  }

  const user = await findUserById(payload.userId);
  res.status(200).json({ user });
});
