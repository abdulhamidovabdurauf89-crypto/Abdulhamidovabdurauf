import { Router } from 'express';
import { get, run } from '../db.js';
import { loadSettings } from '../seed.js';
import { listCourses, getCourseBySlug, listTeachers, listTests } from '../queries.js';
import { createSession, destroySession, getAuthUser, publicUser, hashPassword, verifyPassword } from '../auth.js';
import { apiHandler, bad, email, longText, password, phone, rateLimit, str, oneOf } from '../validate.js';

export const publicRouter = Router();

function clientIp(req: { ip?: string }): string {
  return req.ip || 'unknown';
}

publicRouter.get(
  '/public/overview',
  apiHandler((req, res) => {
    const site = loadSettings();
    const courses = listCourses({ onlyActive: true });
    const teachers = listTeachers();
    const tests = listTests({ onlyActive: true });
    const studentCount = get<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'student'")?.c ?? 0;
    const categories = Array.from(new Set(courses.map((c) => c.category)));
    res.json({
      site,
      stats: {
        courses: courses.length,
        teachers: teachers.length,
        tests: tests.length,
        students: studentCount,
      },
      courses,
      teachers,
      tests,
      categories,
    });
  }),
);

publicRouter.get(
  '/courses',
  apiHandler((req, res) => {
    const category = typeof req.query.category === 'string' && req.query.category.trim() ? req.query.category.trim() : undefined;
    res.json({ courses: listCourses({ onlyActive: true, category }) });
  }),
);

publicRouter.get(
  '/courses/:slug',
  apiHandler((req, res) => {
    const course = getCourseBySlug(String(req.params.slug));
    if (!course || !course.is_active) throw bad('Kurs topilmadi.');
    res.json({ course });
  }),
);

publicRouter.get(
  '/teachers',
  apiHandler((_req, res) => {
    res.json({ teachers: listTeachers() });
  }),
);

// ---------------- Contact / application form ----------------
publicRouter.post(
  '/inquiries',
  apiHandler((req, res) => {
    rateLimit(`inquiry:${clientIp(req)}`, 8, 10 * 60 * 1000);
    const body = req.body ?? {};
    const name = str(body.name, 2, 80, 'Ism');
    const phoneNumber = phone(body.phone, 'Telefon raqam');
    const serviceType = str(body.service_type, 2, 80, 'Xizmat turi');
    const message = longText(body.message, 1000, 'Loyiha haqida ma’lumot');
    const result = run("INSERT INTO inquiries (name, phone, service_type, message, status) VALUES (?, ?, ?, ?, 'new')", [
      name,
      phoneNumber,
      serviceType,
      message,
    ]);
    res.status(201).json({
      ok: true,
      inquiry: { id: result.lastId, name, phone: phoneNumber, service_type: serviceType, message, status: 'new' },
      message: 'Arizangiz muvaffaqiyatli qabul qilindi. Tez orada siz bilan bog‘lanamiz.',
    });
  }),
);

// ---------------- Auth ----------------
publicRouter.post(
  '/auth/register',
  apiHandler((req, res) => {
    rateLimit(`register:${clientIp(req)}`, 10, 60 * 60 * 1000);
    const body = req.body ?? {};
    const fullName = str(body.full_name, 2, 80, 'To‘liq ism');
    const emailAddr = email(body.email);
    const phoneNumber = phone(body.phone, 'Telefon raqam');
    const pwd = password(body.password, 'Parol');
    if (get('SELECT id FROM users WHERE email = ?', [emailAddr])) {
      res.status(409).json({ error: 'Bu email allaqachon ro‘yxatdan o‘tgan. Tizimga kirishga urinib ko‘ring.' });
      return;
    }
    const result = run(
      "INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, 'student')",
      [emailAddr, hashPassword(pwd), fullName, phoneNumber],
    );
    const user = get<{ id: number; email: string; full_name: string; phone: string; role: 'student' }>(
      'SELECT id, email, full_name, phone, role FROM users WHERE id = ?',
      [result.lastId],
    )!;
    createSession(user.id, res, req);
    res.status(201).json({ user: publicUser(user) });
  }),
);

publicRouter.post(
  '/auth/login',
  apiHandler((req, res) => {
    rateLimit(`login:${clientIp(req)}`, 12, 5 * 60 * 1000);
    const body = req.body ?? {};
    const emailAddr = String(body.email ?? '').trim().toLowerCase();
    const pwd = String(body.password ?? '');
    if (!emailAddr || !pwd) throw bad('Email va parolni kiriting.');
    const row = get<{ id: number; email: string; full_name: string; phone: string; role: 'student' | 'admin'; password_hash: string }>(
      'SELECT id, email, full_name, phone, role, password_hash FROM users WHERE email = ?',
      [emailAddr],
    );
    if (!row || !verifyPassword(pwd, row.password_hash)) {
      res.status(401).json({ error: 'Email yoki parol noto‘g‘ri.' });
      return;
    }
    createSession(row.id, res, req);
    res.json({ user: publicUser(row) });
  }),
);

publicRouter.post(
  '/auth/logout',
  apiHandler((req, res) => {
    destroySession(req, res);
    res.json({ ok: true });
  }),
);

publicRouter.get(
  '/auth/me',
  apiHandler((req, res) => {
    const user = getAuthUser(req);
    res.json({ user: user ? publicUser(user) : null });
  }),
);

// keep enum helper referenced for consistent error messages elsewhere
void oneOf;
