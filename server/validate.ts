import type { NextFunction, Request, Response } from 'express';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function bad(message: string): HttpError {
  return new HttpError(400, message);
}

export function str(value: unknown, min: number, max: number, label: string, required = true): string {
  if (value === undefined || value === null) {
    if (!required) return '';
    throw bad(`${label} maydoni to‘ldirilishi shart.`);
  }
  const s = String(value).trim().replace(/\s+/g, ' ');
  if (s.length < min) {
    if (!required && s.length === 0) return '';
    throw bad(`${label} kamida ${min} ta belgidan iborat bo‘lishi kerak.`);
  }
  if (s.length > max) throw bad(`${label} juda uzun (maksimum ${max} belgi).`);
  return s;
}

export function longText(value: unknown, max: number, label: string, min = 0): string {
  const s = String(value ?? '').trim();
  if (s.length < min) throw bad(`${label} kamida ${min} ta belgidan iborat bo‘lishi kerak.`);
  if (s.length > max) throw bad(`${label} juda uzun (maksimum ${max} belgi).`);
  return s;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

export function email(value: unknown, label = 'Email'): string {
  const s = str(value, 5, 120, label).toLowerCase();
  if (!EMAIL_RE.test(s)) throw bad(`${label} formati noto‘g‘ri.`);
  return s;
}

export function phone(value: unknown, label = 'Telefon raqam'): string {
  const s = String(value ?? '').trim();
  const digits = s.replace(/[^\d]/g, '');
  if (digits.length < 9 || digits.length > 15) throw bad(`${label} noto‘g‘ri kiritildi (masalan: +998 90 123 45 67).`);
  if (!/^[+\d\s()-]+$/.test(s)) throw bad(`${label} faqat raqam va standart belgilardan iborat bo‘lsin.`);
  return s;
}

export function password(value: unknown, label = 'Parol'): string {
  const s = String(value ?? '');
  if (s.length < 8) throw bad(`${label} kamida 8 ta belgidan iborat bo‘lishi kerak.`);
  if (s.length > 100) throw bad(`${label} juda uzun.`);
  if (!/[a-zA-Z]/.test(s) || !/\d/.test(s)) throw bad(`${label} kamida bitta harf va bitta raqamdan iborat bo‘lsin.`);
  return s;
}

export function int(value: unknown, label: string, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw bad(`${label} noto‘g‘ri qiymat.`);
  return n;
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  const s = String(value ?? '');
  if (!(allowed as readonly string[]).includes(s)) throw bad(`${label} uchun noto‘g‘ri qiymat.`);
  return s as T;
}

export function urlOrPath(value: unknown, max: number, label: string): string {
  const s = String(value ?? '').trim();
  if (s.length === 0) return '';
  if (s.length > max) throw bad(`${label} juda uzun.`);
  if (s.startsWith('@')) {
    const handle = s.slice(1).replace(/[^a-zA-Z0-9_.]/g, '');
    return `https://t.me/${handle}`;
  }
  if (s.startsWith('/')) return s;
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    /* ignore */
  }
  throw bad(`${label} to‘g‘ri havola bo‘lishi kerak (https://...).`);
}

export function parseId(value: unknown, label = 'ID'): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw bad(`${label} noto‘g‘ri.`);
  return n;
}

export function apiHandler(
  fn: (req: Request, res: Response) => void | Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    Promise.resolve()
      .then(() => fn(req, res))
      .catch((err) => {
        if (err instanceof HttpError) {
          res.status(err.status).json({ error: err.message });
        } else {
          next(err);
        }
      });
  };
}

// very small in-memory rate limiter (per process)
const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  current.count += 1;
  if (current.count > limit) throw new HttpError(429, 'Juda ko‘p urinish. Iltimos, birozdan so‘ng qayta urinib ko‘ring.');
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
  }
}
