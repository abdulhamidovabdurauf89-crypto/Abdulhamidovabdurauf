import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { initDb } from './db.js';
import { seed } from './seed.js';
import { publicRouter } from './routes/public.js';
import { studentRouter } from './routes/student.js';
import { adminRouter } from './routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
  next();
});

app.use(express.json({ limit: '256kb' }));

// reject non-JSON mutation bodies to reduce CSRF surface on cookie-authenticated API
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const contentType = req.headers['content-type'] ?? '';
    const hasBody = Number(req.headers['content-length'] ?? 0) > 0 || req.headers['transfer-encoding'];
    if (hasBody && !contentType.includes('application/json')) {
      res.status(415).json({ error: 'Content-Type application/json bo‘lishi kerak.' });
      return;
    }
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'ediverse', time: new Date().toISOString() });
});

app.use('/api', publicRouter);
app.use('/api', studentRouter);
app.use('/api/admin', adminRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API yo‘nalishi topilmadi.' });
});

const clientDir = path.resolve(__dirname, '..', 'dist', 'client');
if (fs.existsSync(clientDir)) {
  app.use(express.static(clientDir, { index: false, maxAge: '1h' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.type('text/plain').send('EDUVERSE server ishlamoqda. Frontend build qilinmagan: `npm run build`.');
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (res.headersSent) return;
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: 'So‘rov formati noto‘g‘ri (JSON xatosi).' });
    return;
  }
  console.error('[server] unhandled error:', err);
  res.status(500).json({ error: 'Serverda kutilmagan xatolik yuz berdi. Iltimos, keyinroq qayta urinib ko‘ring.' });
});

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

async function main() {
  await initDb();
  seed();
  app.listen(PORT, HOST, () => {
    console.log(`EDUVERSE server listening on http://${HOST}:${PORT}`);
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      console.log('[seed] ADMIN_EMAIL/ADMIN_PASSWORD not set — demo admin credentials were seeded (see README).');
    }
  });
}

main().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
