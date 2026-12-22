import { Router } from 'express';
import { all, get, run, tx } from '../db.js';
import { requireAdmin } from '../auth.js';
import { loadSettings, saveSettings } from '../seed.js';
import {
  attendanceStats,
  getCourse,
  listCourses,
  listTeachers,
  listTests,
  slugify,
  testQuestions,
  uniqueSlug,
} from '../queries.js';
import {
  apiHandler,
  bad,
  email,
  HttpError,
  int,
  longText,
  oneOf,
  parseId,
  phone,
  str,
  urlOrPath,
} from '../validate.js';
import type { SiteSettings } from '../types.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

const INQUIRY_STATUSES = ['new', 'contacted', 'enrolled', 'closed'] as const;
const ENROLLMENT_STATUSES = ['active', 'paused', 'completed'] as const;
const ATTENDANCE_STATUSES = ['present', 'absent', 'late'] as const;

// ---------------- Overview / analytics ----------------
adminRouter.get(
  '/overview',
  apiHandler((_req, res) => {
    const count = (sql: string) => get<{ c: number }>(sql)?.c ?? 0;
    const totals = {
      students: count("SELECT COUNT(*) AS c FROM users WHERE role = 'student'"),
      courses: count('SELECT COUNT(*) AS c FROM courses'),
      active_courses: count('SELECT COUNT(*) AS c FROM courses WHERE is_active = 1'),
      teachers: count('SELECT COUNT(*) AS c FROM teachers'),
      tests: count('SELECT COUNT(*) AS c FROM tests'),
      inquiries: count('SELECT COUNT(*) AS c FROM inquiries'),
      new_inquiries: count("SELECT COUNT(*) AS c FROM inquiries WHERE status = 'new'"),
      enrollments: count('SELECT COUNT(*) AS c FROM enrollments'),
      attempts: count('SELECT COUNT(*) AS c FROM attempts'),
      submissions_pending: count("SELECT COUNT(*) AS c FROM submissions WHERE status = 'submitted'"),
    };
    const avg = get<{ v: number | null }>('SELECT AVG(CAST(score AS REAL) / total) * 100 AS v FROM attempts')?.v;

    const inquiries_by_status: Record<string, number> = { new: 0, contacted: 0, enrolled: 0, closed: 0 };
    for (const r of all<{ status: string; c: number }>('SELECT status, COUNT(*) AS c FROM inquiries GROUP BY status')) {
      inquiries_by_status[r.status] = r.c;
    }

    const enrollments_by_course = all<{ id: number; title: string; c: number }>(
      `SELECT c.id, c.title, COUNT(e.id) AS c
         FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id
        GROUP BY c.id ORDER BY COUNT(e.id) DESC, c.id`,
    );

    const inquiries_recent = all(
      'SELECT id, name, phone, service_type, message, status, created_at FROM inquiries ORDER BY id DESC LIMIT 5',
    );

    const attempts_recent = all<{
      id: number;
      user_name: string;
      test_title: string;
      score: number;
      total: number;
      created_at: string;
    }>(
      `SELECT a.id, u.full_name AS user_name, t.title AS test_title, a.score, a.total, a.created_at
         FROM attempts a JOIN users u ON u.id = a.user_id JOIN tests t ON t.id = a.test_id
        ORDER BY a.id DESC LIMIT 5`,
    ).map((a) => ({ ...a, percent: a.total > 0 ? Math.round((a.score / a.total) * 100) : 0 }));

    const avg_score_by_test = all<{ id: number; title: string; avg_percent: number | null; attempts: number }>(
      `SELECT t.id, t.title,
              CASE WHEN COUNT(a.id) = 0 THEN NULL ELSE ROUND(AVG(CAST(a.score AS REAL) / a.total) * 100) END AS avg_percent,
              COUNT(a.id) AS attempts
         FROM tests t LEFT JOIN attempts a ON a.test_id = t.id
        GROUP BY t.id ORDER BY t.id`,
    );

    const att = { present: 0, absent: 0, late: 0 };
    for (const r of all<{ status: string; c: number }>('SELECT status, COUNT(*) AS c FROM attendance GROUP BY status')) {
      if (r.status in att) att[r.status as keyof typeof att] = r.c;
    }

    const userStats = all<{ id: number; full_name: string; email: string; c: number }>(
      `SELECT u.id, u.full_name, u.email, COUNT(e.id) AS c
         FROM users u LEFT JOIN enrollments e ON e.user_id = u.id
        WHERE u.role = 'student' GROUP BY u.id ORDER BY u.id DESC LIMIT 8`,
    );

    res.json({
      totals,
      avg_score_percent: avg == null ? null : Math.round(avg),
      inquiries_by_status,
      enrollments_by_course,
      inquiries_recent,
      attempts_recent,
      avg_score_by_test,
      attendance_summary: att,
      recent_students: userStats,
    });
  }),
);

// ---------------- Site content ----------------
function validateSettings(raw: Record<string, unknown>): SiteSettings {
  return {
    brandName: str(raw.brandName, 2, 40, 'Brend nomi'),
    tagline: str(raw.tagline, 0, 60, 'Slogan', false),
    heroBadge: str(raw.heroBadge, 0, 60, 'Hero belgisi', false),
    heroTitle: longText(raw.heroTitle, 160, 'Hero sarlavha', 4),
    heroSubtitle: longText(raw.heroSubtitle, 600, 'Hero tavsif'),
    aboutTitle: longText(raw.aboutTitle, 140, 'Biz haqimizda sarlavhasi', 4),
    aboutText: longText(raw.aboutText, 2000, 'Biz haqimizda matni'),
    phone: str(raw.phone, 0, 40, 'Telefon', false),
    email: String(raw.email ?? '').trim() ? email(raw.email, 'Email') : '',
    telegram: urlOrPath(raw.telegram, 200, 'Telegram havolasi'),
    instagram: urlOrPath(raw.instagram, 200, 'Instagram havolasi'),
    address: str(raw.address, 0, 160, 'Manzil', false),
    workingHours: str(raw.workingHours, 0, 100, 'Ish vaqti', false),
    demoNotice: longText(raw.demoNotice ?? '', 500, 'Demo ogohlantirish'),
  };
}

adminRouter.get(
  '/settings',
  apiHandler((_req, res) => {
    res.json({ site: loadSettings() });
  }),
);

adminRouter.put(
  '/settings',
  apiHandler((req, res) => {
    const site = validateSettings(req.body ?? {});
    saveSettings(site);
    res.json({ site });
  }),
);

// ---------------- Inquiries ----------------
adminRouter.get(
  '/inquiries',
  apiHandler((req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const rows = status
      ? all(
          'SELECT id, name, phone, service_type, message, status, created_at FROM inquiries WHERE status = ? ORDER BY id DESC',
          [status],
        )
      : all('SELECT id, name, phone, service_type, message, status, created_at FROM inquiries ORDER BY id DESC');
    res.json({ inquiries: rows });
  }),
);

adminRouter.patch(
  '/inquiries/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Ariza');
    if (!get('SELECT id FROM inquiries WHERE id = ?', [id])) throw new HttpError(404, 'Ariza topilmadi.');
    const status = oneOf(req.body?.status, INQUIRY_STATUSES, 'Holat');
    run('UPDATE inquiries SET status = ? WHERE id = ?', [status, id]);
    res.json({ inquiry: get('SELECT * FROM inquiries WHERE id = ?', [id]) });
  }),
);

adminRouter.delete(
  '/inquiries/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Ariza');
    run('DELETE FROM inquiries WHERE id = ?', [id]);
    res.json({ ok: true });
  }),
);

// ---------------- Teachers ----------------
adminRouter.get(
  '/teachers',
  apiHandler((_req, res) => {
    res.json({ teachers: listTeachers() });
  }),
);

function validateTeacher(raw: Record<string, unknown>) {
  const color = String(raw.color ?? '#38bdf8').trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw bad('Rang #rrggbb formatida bo‘lishi kerak.');
  return {
    name: str(raw.name, 2, 80, 'Ism'),
    specialty: str(raw.specialty, 2, 100, 'Mutaxassislik'),
    experience: str(raw.experience, 0, 60, 'Tajriba', false),
    bio: longText(raw.bio ?? '', 1000, 'Biografiya'),
    achievements: str(raw.achievements, 0, 200, 'Yutuqlar', false),
    color,
  };
}

adminRouter.post(
  '/teachers',
  apiHandler((req, res) => {
    const t = validateTeacher(req.body ?? {});
    const r = run(
      'INSERT INTO teachers (name, specialty, experience, bio, achievements, color) VALUES (?, ?, ?, ?, ?, ?)',
      [t.name, t.specialty, t.experience, t.bio, t.achievements, t.color],
    );
    res.status(201).json({ teacher: get('SELECT * FROM teachers WHERE id = ?', [r.lastId]) });
  }),
);

adminRouter.put(
  '/teachers/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'O‘qituvchi');
    if (!get('SELECT id FROM teachers WHERE id = ?', [id])) throw new HttpError(404, 'O‘qituvchi topilmadi.');
    const t = validateTeacher(req.body ?? {});
    run('UPDATE teachers SET name = ?, specialty = ?, experience = ?, bio = ?, achievements = ?, color = ? WHERE id = ?', [
      t.name,
      t.specialty,
      t.experience,
      t.bio,
      t.achievements,
      t.color,
      id,
    ]);
    res.json({ teacher: get('SELECT * FROM teachers WHERE id = ?', [id]) });
  }),
);

adminRouter.delete(
  '/teachers/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'O‘qituvchi');
    run('DELETE FROM teachers WHERE id = ?', [id]);
    res.json({ ok: true });
  }),
);

// ---------------- Courses ----------------
function validateCourse(raw: Record<string, unknown>) {
  const teacherRaw = raw.teacher_id;
  let teacherId: number | null = null;
  if (teacherRaw !== null && teacherRaw !== undefined && teacherRaw !== '' && Number(teacherRaw) !== 0) {
    teacherId = int(teacherRaw, 'O‘qituvchi', 1, 1_000_000);
    if (!get('SELECT id FROM teachers WHERE id = ?', [teacherId])) throw bad('Tanlangan o‘qituvchi topilmadi.');
  }
  return {
    title: str(raw.title, 2, 90, 'Kurs nomi'),
    category: str(raw.category, 2, 40, 'Yo‘nalish'),
    description: longText(raw.description ?? '', 2000, 'Tavsif'),
    duration: str(raw.duration, 0, 40, 'Davomiylik', false),
    price: str(raw.price, 0, 80, 'Narx', false),
    schedule: str(raw.schedule, 0, 100, 'Dars jadvali', false),
    level: str(raw.level, 0, 60, 'Daraja', false),
    teacher_id: teacherId,
    is_active: raw.is_active === false || raw.is_active === 0 ? 0 : 1,
  };
}

adminRouter.get(
  '/courses',
  apiHandler((_req, res) => {
    res.json({ courses: listCourses() });
  }),
);

adminRouter.post(
  '/courses',
  apiHandler((req, res) => {
    const c = validateCourse(req.body ?? {});
    const slug = uniqueSlug(c.title);
    const r = run(
      `INSERT INTO courses (slug, title, category, description, duration, price, schedule, level, teacher_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [slug, c.title, c.category, c.description, c.duration, c.price, c.schedule, c.level, c.teacher_id, c.is_active],
    );
    res.status(201).json({ course: getCourse(r.lastId) });
  }),
);

adminRouter.put(
  '/courses/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Kurs');
    const existing = get<{ id: number; slug: string; title: string }>('SELECT id, slug, title FROM courses WHERE id = ?', [id]);
    if (!existing) throw new HttpError(404, 'Kurs topilmadi.');
    const c = validateCourse(req.body ?? {});
    let slug = existing.slug;
    if (slugify(c.title) !== existing.slug && existing.slug === slugify(existing.title)) {
      slug = uniqueSlug(c.title, id);
    }
    run(
      `UPDATE courses SET slug = ?, title = ?, category = ?, description = ?, duration = ?, price = ?, schedule = ?, level = ?, teacher_id = ?, is_active = ?
        WHERE id = ?`,
      [slug, c.title, c.category, c.description, c.duration, c.price, c.schedule, c.level, c.teacher_id, c.is_active, id],
    );
    res.json({ course: getCourse(id) });
  }),
);

adminRouter.delete(
  '/courses/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Kurs');
    run('DELETE FROM courses WHERE id = ?', [id]);
    res.json({ ok: true });
  }),
);

// ---------------- Tests & questions ----------------
function parseOptions(value: unknown): string[] {
  if (!Array.isArray(value)) throw bad('Javob variantlari ro‘yxat ko‘rinishida bo‘lishi kerak.');
  const options = value.map((o) => String(o ?? '').trim()).filter((o) => o.length > 0);
  if (options.length < 2) throw bad('Kamida 2 ta javob varianti kerak.');
  if (options.length > 5) throw bad('Ko‘pi bilan 5 ta javob varianti bo‘lishi mumkin.');
  for (const o of options) if (o.length > 200) throw bad('Javob varianti juda uzun.');
  return options;
}

function validateTest(raw: Record<string, unknown>) {
  let courseId: number | null = null;
  if (raw.course_id !== null && raw.course_id !== undefined && raw.course_id !== '' && Number(raw.course_id) !== 0) {
    courseId = int(raw.course_id, 'Kurs', 1, 1_000_000);
    if (!get('SELECT id FROM courses WHERE id = ?', [courseId])) throw bad('Tanlangan kurs topilmadi.');
  }
  return {
    title: str(raw.title, 2, 100, 'Test nomi'),
    category: str(raw.category, 2, 40, 'Yo‘nalish'),
    description: longText(raw.description ?? '', 500, 'Tavsif'),
    course_id: courseId,
    is_active: raw.is_active === false || raw.is_active === 0 ? 0 : 1,
  };
}

adminRouter.get(
  '/tests',
  apiHandler((_req, res) => {
    res.json({ tests: listTests() });
  }),
);

adminRouter.post(
  '/tests',
  apiHandler((req, res) => {
    const t = validateTest(req.body ?? {});
    const r = run('INSERT INTO tests (title, category, description, course_id, is_active) VALUES (?, ?, ?, ?, ?)', [
      t.title,
      t.category,
      t.description,
      t.course_id,
      t.is_active,
    ]);
    res.status(201).json({ test: get('SELECT * FROM tests WHERE id = ?', [r.lastId]) });
  }),
);

adminRouter.put(
  '/tests/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Test');
    if (!get('SELECT id FROM tests WHERE id = ?', [id])) throw new HttpError(404, 'Test topilmadi.');
    const t = validateTest(req.body ?? {});
    run('UPDATE tests SET title = ?, category = ?, description = ?, course_id = ?, is_active = ? WHERE id = ?', [
      t.title,
      t.category,
      t.description,
      t.course_id,
      t.is_active,
      id,
    ]);
    res.json({ test: get('SELECT * FROM tests WHERE id = ?', [id]) });
  }),
);

adminRouter.delete(
  '/tests/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Test');
    run('DELETE FROM tests WHERE id = ?', [id]);
    res.json({ ok: true });
  }),
);

adminRouter.get(
  '/tests/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Test');
    const test = get('SELECT * FROM tests WHERE id = ?', [id]);
    if (!test) throw new HttpError(404, 'Test topilmadi.');
    const questions = testQuestions(id).map((q) => {
      let options: string[] = [];
      try {
        options = JSON.parse(q.options);
      } catch {
        options = [];
      }
      return { id: q.id, prompt: q.prompt, options, correct_index: q.correct_index };
    });
    res.json({ test, questions });
  }),
);

adminRouter.post(
  '/tests/:id/questions',
  apiHandler((req, res) => {
    const testId = parseId(req.params.id, 'Test');
    if (!get('SELECT id FROM tests WHERE id = ?', [testId])) throw new HttpError(404, 'Test topilmadi.');
    const prompt = str(req.body?.prompt, 3, 500, 'Savol matni');
    const options = parseOptions(req.body?.options);
    const correctIndex = int(req.body?.correct_index, 'To‘g‘ri javob', 0, options.length - 1);
    const pos = get<{ p: number }>('SELECT COALESCE(MAX(position), -1) + 1 AS p FROM questions WHERE test_id = ?', [testId])?.p ?? 0;
    const r = run('INSERT INTO questions (test_id, prompt, options, correct_index, position) VALUES (?, ?, ?, ?, ?)', [
      testId,
      prompt,
      JSON.stringify(options),
      correctIndex,
      pos,
    ]);
    res.status(201).json({ question: { id: r.lastId, prompt, options, correct_index: correctIndex } });
  }),
);

adminRouter.delete(
  '/questions/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Savol');
    run('DELETE FROM questions WHERE id = ?', [id]);
    res.json({ ok: true });
  }),
);

// ---------------- Students / enrollments / attendance ----------------
adminRouter.get(
  '/students',
  apiHandler((_req, res) => {
    const students = all<{
      id: number;
      full_name: string;
      email: string;
      phone: string;
      created_at: string;
    }>("SELECT id, full_name, email, phone, created_at FROM users WHERE role = 'student' ORDER BY id DESC");
    res.json({ students });
  }),
);

function mapEnrollmentRow(e: { id: number; status: string; created_at: string; user_id: number; course_id: number; full_name: string; email: string; course_title: string }) {
  return {
    id: e.id,
    status: e.status,
    created_at: e.created_at,
    user: { id: e.user_id, full_name: e.full_name, email: e.email },
    course: { id: e.course_id, title: e.course_title },
    attendance: attendanceStats(e.id),
  };
}

const ENROLLMENT_SELECT = `
  SELECT e.id, e.status, e.created_at, e.user_id, e.course_id, u.full_name, u.email, c.title AS course_title
    FROM enrollments e JOIN users u ON u.id = e.user_id JOIN courses c ON c.id = e.course_id
`;

adminRouter.get(
  '/enrollments',
  apiHandler((req, res) => {
    const courseId = req.query.course_id ? parseId(req.query.course_id, 'Kurs') : null;
    const rows = courseId
      ? all<Parameters<typeof mapEnrollmentRow>[0]>(`${ENROLLMENT_SELECT} WHERE e.course_id = ? ORDER BY e.id DESC`, [courseId])
      : all<Parameters<typeof mapEnrollmentRow>[0]>(`${ENROLLMENT_SELECT} ORDER BY e.id DESC`);
    res.json({ enrollments: rows.map(mapEnrollmentRow) });
  }),
);

adminRouter.post(
  '/enrollments',
  apiHandler((req, res) => {
    const userId = int(req.body?.user_id, 'O‘quvchi', 1, 1_000_000);
    const courseId = int(req.body?.course_id, 'Kurs', 1, 1_000_000);
    const student = get<{ id: number; role: string }>('SELECT id, role FROM users WHERE id = ?', [userId]);
    if (!student || student.role !== 'student') throw bad('O‘quvchi topilmadi.');
    const course = getCourse(courseId);
    if (!course) throw bad('Kurs topilmadi.');
    if (get('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?', [userId, courseId])) {
      throw new HttpError(409, 'Bu o‘quvchi allaqachon ushbu kursga yozilgan.');
    }
    const r = run("INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, 'active')", [userId, courseId]);
    const row = get<Parameters<typeof mapEnrollmentRow>[0]>(`${ENROLLMENT_SELECT} WHERE e.id = ?`, [r.lastId])!;
    res.status(201).json({ enrollment: mapEnrollmentRow(row) });
  }),
);

adminRouter.patch(
  '/enrollments/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Yozilish');
    if (!get('SELECT id FROM enrollments WHERE id = ?', [id])) throw new HttpError(404, 'Yozilish topilmadi.');
    const status = oneOf(req.body?.status, ENROLLMENT_STATUSES, 'Holat');
    run('UPDATE enrollments SET status = ? WHERE id = ?', [status, id]);
    res.json({ ok: true });
  }),
);

adminRouter.delete(
  '/enrollments/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Yozilish');
    run('DELETE FROM enrollments WHERE id = ?', [id]);
    res.json({ ok: true });
  }),
);

adminRouter.post(
  '/attendance',
  apiHandler((req, res) => {
    const enrollmentId = int(req.body?.enrollment_id, 'Yozilish', 1, 1_000_000);
    if (!get('SELECT id FROM enrollments WHERE id = ?', [enrollmentId])) throw new HttpError(404, 'Yozilish topilmadi.');
    const date = String(req.body?.date ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw bad('Sana YYYY-MM-DD formatida bo‘lishi kerak.');
    const status = oneOf(req.body?.status, ATTENDANCE_STATUSES, 'Holat');
    run(
      `INSERT INTO attendance (enrollment_id, date, status) VALUES (?, ?, ?)
       ON CONFLICT(enrollment_id, date) DO UPDATE SET status = excluded.status`,
      [enrollmentId, date, status],
    );
    res.status(201).json({ ok: true });
  }),
);

adminRouter.get(
  '/enrollments/:id/attendance',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Yozilish');
    if (!get('SELECT id FROM enrollments WHERE id = ?', [id])) throw new HttpError(404, 'Yozilish topilmadi.');
    const rows = all('SELECT id, enrollment_id, date, status FROM attendance WHERE enrollment_id = ? ORDER BY date DESC', [id]);
    res.json({ attendance: rows, stats: attendanceStats(id) });
  }),
);

// ---------------- Homework & submissions ----------------
adminRouter.get(
  '/homework',
  apiHandler((_req, res) => {
    const rows = all(
      `SELECT h.id, h.course_id, h.title, h.description, h.due_date, h.created_at, c.title AS course_title,
              (SELECT COUNT(*) FROM submissions s WHERE s.homework_id = h.id) AS submissions_count,
              (SELECT COUNT(*) FROM submissions s WHERE s.homework_id = h.id AND s.status = 'submitted') AS pending_count
         FROM homework h JOIN courses c ON c.id = h.course_id
        ORDER BY h.id DESC`,
    );
    res.json({ homework: rows });
  }),
);

adminRouter.post(
  '/homework',
  apiHandler((req, res) => {
    const courseId = int(req.body?.course_id, 'Kurs', 1, 1_000_000);
    if (!get('SELECT id FROM courses WHERE id = ?', [courseId])) throw bad('Kurs topilmadi.');
    const title = str(req.body?.title, 3, 150, 'Vazifa nomi');
    const description = longText(req.body?.description ?? '', 2000, 'Tavsif');
    const dueDate = String(req.body?.due_date ?? '').trim();
    if (dueDate && (/^\d{4}-\d{2}-\d{2}$/.test(dueDate) === false || Number.isNaN(Date.parse(dueDate)))) {
      throw bad('Muddat YYYY-MM-DD formatida bo‘lishi kerak.');
    }
    const r = run('INSERT INTO homework (course_id, title, description, due_date) VALUES (?, ?, ?, ?)', [
      courseId,
      title,
      description,
      dueDate,
    ]);
    res.status(201).json({ homework: get('SELECT * FROM homework WHERE id = ?', [r.lastId]) });
  }),
);

adminRouter.delete(
  '/homework/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Vazifa');
    run('DELETE FROM homework WHERE id = ?', [id]);
    res.json({ ok: true });
  }),
);

adminRouter.get(
  '/homework/:id/submissions',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Vazifa');
    const submissions = all(
      `SELECT s.id, s.homework_id, s.user_id, s.content, s.status, s.grade, s.submitted_at, u.full_name AS user_name
         FROM submissions s JOIN users u ON u.id = s.user_id
        WHERE s.homework_id = ? ORDER BY s.id DESC`,
      [id],
    );
    res.json({ submissions });
  }),
);

adminRouter.patch(
  '/submissions/:id',
  apiHandler((req, res) => {
    const id = parseId(req.params.id, 'Topshiriq');
    const sub = get<{ id: number }>('SELECT id FROM submissions WHERE id = ?', [id]);
    if (!sub) throw new HttpError(404, 'Topshiriq topilmadi.');
    const grade = str(req.body?.grade, 0, 20, 'Baho', false);
    const status = oneOf(req.body?.status ?? 'reviewed', ['submitted', 'reviewed'] as const, 'Holat');
    run('UPDATE submissions SET grade = ?, status = ? WHERE id = ?', [grade, status, id]);
    res.json({ submission: get('SELECT * FROM submissions WHERE id = ?', [id]) });
  }),
);

void phone;
void tx;
