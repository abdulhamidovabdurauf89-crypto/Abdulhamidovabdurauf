import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { get, run } from './db.js';
import type { SessionUser } from './types.js';

const COOKIE_NAME = 'edu_session';
const SESSION_DAYS = 7;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `s1:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 's1') return false;
  const [, salt, hash] = parts;
  try {
    const expected = Buffer.from(hash, 'hex');
    const actual = crypto.scryptSync(password, salt, 64);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function createSession(userId: number, res: Response, req: Request): void {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  run('DELETE FROM sessions WHERE expires_at < ?', [new Date().toISOString()]);
  run('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)', [
    hashToken(token),
    userId,
    expires.toISOString(),
  ]);
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 3600}${
      req.secure ? '; Secure' : ''
    }`,
  );
}

export function destroySession(req: Request, res: Response): void {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (token) run('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export function loadUser(req: Request): SessionUser | null {
  if (req.user) return req.user;
  const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
  if (!token) return null;
  const row = get<SessionUser & { expires_at: string }>(
    `SELECT u.id, u.email, u.full_name, u.phone, u.role, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`,
    [hashToken(token)],
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    run('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
    return null;
  }
  const user: SessionUser = {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    phone: row.phone,
    role: row.role,
  };
  req.user = user;
  return user;
}

export function getAuthUser(req: Request): SessionUser | null {
  return loadUser(req);
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const user = loadUser(req);
  if (!user) {
    res.status(401).json({ error: 'Avval tizimga kiring.' });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const user = loadUser(req);
  if (!user) {
    res.status(401).json({ error: 'Avval tizimga kiring.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Bu bo‘limga faqat administrator kira oladi.' });
    return;
  }
  next();
}

export function publicUser(user: SessionUser): SessionUser {
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    role: user.role,
  };
}
