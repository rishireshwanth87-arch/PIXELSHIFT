import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { hashPassword, verifyPassword } from '../security/cryptoAuth.js';

const DATA_DIR =
  process.env.VERCEL === '1'
    ? path.join('/tmp', '.pixelshift-data')
    : path.resolve(process.cwd(), '.data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

const StoredUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  passwordSalt: z.string(),
  passwordHash: z.string(),
  acceptedTermsAt: z.string(),
  createdAt: z.string()
});

export type StoredUser = z.infer<typeof StoredUserSchema>;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt
  };
}

async function readUsers(): Promise<StoredUser[]> {
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => StoredUserSchema.safeParse(item))
      .filter((r): r is { success: true; data: StoredUser } => r.success)
      .map((r) => r.data);
  } catch {
    return [];
  }
}

async function writeUsers(users: StoredUser[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ ok: true; user: PublicUser } | { ok: false; error: string }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const users = await readUsers();

  if (users.some((u) => u.email === normalizedEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }

  const { salt, hash } = hashPassword(input.password);
  const now = new Date().toISOString();
  const newUser: StoredUser = {
    id: `usr_${crypto.randomBytes(8).toString('hex')}`,
    name: input.name.trim(),
    email: normalizedEmail,
    passwordSalt: salt,
    passwordHash: hash,
    acceptedTermsAt: now,
    createdAt: now
  };

  users.push(newUser);
  await writeUsers(users);
  return { ok: true, user: toPublicUser(newUser) };
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<PublicUser | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const users = await readUsers();
  const user = users.find((u) => u.email === normalizedEmail);
  if (!user) return null;

  const valid = verifyPassword(password, user.passwordSalt, user.passwordHash);
  return valid ? toPublicUser(user) : null;
}

export async function findUserById(id: string): Promise<PublicUser | null> {
  const users = await readUsers();
  const user = users.find((u) => u.id === id);
  return user ? toPublicUser(user) : null;
}
