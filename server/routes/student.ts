import { Router } from 'express';
import { all, get, run } from '../db.js';
import { requireAuth, publicUser } from '../auth.js';
import { apiHandler, bad, HttpError, int, longText, parseId } from '../validate.js';
import {
  attendanceStats,
  buildAttemptDetails,
  getCourse,
  listCourses,
  listTests,
  testQuestions,
  type TestSummary,
} from '../queries.js';

export const studentRouter = Router();
studentRouter.use(requireAuth);

studentRouter.get(
  '/me/dashboard',
  apiHandler((req, res) => {
    const user = req.user!;

    const enrollmentRows = all<{ id: number; status: string; created_at: string; course_id: number }>(
      'SELECT id, status, created_at, course_id FROM enrollments WHERE user_id = ? ORDER BY id DESC',
      [user.id],
    );
    const enrollments = enrollmentRows
      .map((e) => {
        const course = getCourse(e.course_id);
        if (!course) return null;
        return {
          id: e.id,
          status: e.status,
          created_at: e.created_at,
          course,
          attendance: attendanceStats(e.id),
        };
      })
      .filter(Boolean);

    const enrolledIds = new Set(enrollmentRows.map((e) => e.course_id));
    const availableCourses = listCourses({ onlyActive: true }).filter((c) => !enrolledIds.has(c.id));

    const attemptStats = all<{ test_id: number; attempts_count: number; best_ratio: number }>(
      'SELECT test_id, COUNT(*) AS attempts_count, MAX(CAST(score AS REAL) / total) AS best_ratio FROM attempts WHERE user_id = ? GROUP BY test_id',
      [user.id],
    );
    const statMap = new Map(attemptStats.map((s) => [s.test_id, s]));

    const tests = listTests({ onlyActive: true }).map((t: TestSummary) => {
      const s = statMap.get(t.id);
      return {
        ...t,
        attempts_count: s?.attempts_count ?? 0,
        best_percent: s ? Math.round(s.best_ratio * 100) : null,
      };
    });

    const attempts = all<{
      id: number;
      test_id: number;
      score: number;
      total: number;
      created_at: string;
      test_title: string;
      category: string;
    }>(
      `SELECT a.id, a.test_id, a.score, a.total, a.created_at, t.title AS test_title, t.category
         FROM attempts a JOIN tests t ON t.id = a.test_id
        WHERE a.user_id = ? ORDER BY a.id DESC LIMIT 50`,
      [user.id],
    ).map((a) => ({ ...a, percent: a.total > 0 ? Math.round((a.score / a.total) * 100) : 0 }));

    const submissionRows = all<{
      id: number;
      homework_id: number;
      content: string;
      status: string;
      grade: string;
      submitted_at: string;
    }>('SELECT id, homework_id, content, status, grade, submitted_at FROM submissions WHERE user_id = ?', [user.id]);
    const subMap = new Map(submissionRows.map((s) => [s.homework_id, s]));

    const homeworks = all<{
      id: number;
      course_id: number;
      title: string;
      description: string;
      due_date: string;
      course_title: string;
    }>(
      `SELECT h.id, h.course_id, h.title, h.description, h.due_date, c.title AS course_title
         FROM homework h
         JOIN courses c ON c.id = h.course_id
         JOIN enrollments e ON e.course_id = h.course_id AND e.user_id = ?
        ORDER BY h.due_date, h.id DESC`,
      [user.id],
    ).map((h) => ({ ...h, submission: subMap.get(h.id) ?? null }));

    const attendanceRows = all<{
      id: number;
      enrollment_id: number;
      date: string;
      status: string;
    }>(
      `SELECT a.id, a.enrollment_id, a.date, a.status
         FROM attendance a JOIN enrollments e ON e.id = a.enrollment_id
        WHERE e.user_id = ? ORDER BY a.date DESC LIMIT 60`,
      [user.id],
    );

    res.json({
      user: publicUser(user),
      enrollments,
      availableCourses,
      tests,
      attempts,
      homeworks,
      attendanceLog: attendanceRows,
    });
  }),
);

studentRouter.post(
  '/courses/:id/enroll',
  apiHandler((req, res) => {
    const user = req.user!;
    const courseId = parseId(req.params.id, 'Kurs');
    const course = getCourse(courseId);
    if (!course || !course.is_active) throw bad('Kurs topilmadi yoki faol emas.');
    const existing = get<{ id: number; status: string; created_at: string }>(
      'SELECT id, status, created_at FROM enrollments WHERE user_id = ? AND course_id = ?',
      [user.id, courseId],
    );
    if (existing) {
      res.json({ enrollment: { ...existing, course }, already: true });
      return;
    }
    const result = run("INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, 'active')", [
      user.id,
      courseId,
    ]);
    res.status(201).json({
      enrollment: { id: result.lastId, status: 'active', created_at: new Date().toISOString(), course },
      already: false,
    });
  }),
);

studentRouter.get(
  '/tests/:id/questions',
  apiHandler((req, res) => {
    const testId = parseId(req.params.id, 'Test');
    const test = get<{ id: number; title: string; category: string; description: string; is_active: number }>(
      'SELECT id, title, category, description, is_active FROM tests WHERE id = ?',
      [testId],
    );
    if (!test || (!test.is_active && req.user!.role !== 'admin')) throw bad('Test topilmadi.');
    const questions = testQuestions(testId).map((q) => {
      let options: string[] = [];
      try {
        options = JSON.parse(q.options);
      } catch {
        options = [];
      }
      return { id: q.id, prompt: q.prompt, options };
    });
    res.json({
      test: { id: test.id, title: test.title, category: test.category, description: test.description },
      questions,
    });
  }),
);

studentRouter.post(
  '/tests/:id/submit',
  apiHandler((req, res) => {
    const user = req.user!;
    const testId = parseId(req.params.id, 'Test');
    const test = get<{ id: number; title: string; is_active: number }>(
      'SELECT id, title, is_active FROM tests WHERE id = ?',
      [testId],
    );
    if (!test || (!test.is_active && user.role !== 'admin')) throw bad('Test topilmadi.');
    const rawAnswers = req.body?.answers;
    if (!rawAnswers || typeof rawAnswers !== 'object' || Array.isArray(rawAnswers)) {
      throw bad('Javoblar yuborilmadi.');
    }
    const questions = testQuestions(testId);
    if (questions.length === 0) throw bad('Ushbu testda hali savollar yo‘q.');

    const answers: Record<string, number> = {};
    let score = 0;
    let answered = 0;
    for (const q of questions) {
      const raw = (rawAnswers as Record<string, unknown>)[String(q.id)];
      if (raw === undefined || raw === null) continue;
      const idx = Number(raw);
      if (!Number.isInteger(idx) || idx < 0 || idx > 3) throw bad('Javob formati noto‘g‘ri.');
      let options: string[] = [];
      try {
        options = JSON.parse(q.options);
      } catch {
        options = [];
      }
      if (idx >= options.length) throw bad('Javob varianti mavjud emas.');
      answers[String(q.id)] = idx;
      answered += 1;
      if (idx === q.correct_index) score += 1;
    }

    const total = questions.length;
    const result = run('INSERT INTO attempts (test_id, user_id, score, total, answers) VALUES (?, ?, ?, ?, ?)', [
      testId,
      user.id,
      score,
      total,
      JSON.stringify(answers),
    ]);
    const attempt = get<{ id: number; score: number; total: number; created_at: string }>(
      'SELECT id, score, total, created_at FROM attempts WHERE id = ?',
      [result.lastId],
    )!;
    res.status(201).json({
      attempt: {
        ...attempt,
        test_id: testId,
        test_title: test.title,
        percent: total > 0 ? Math.round((score / total) * 100) : 0,
        answered,
      },
      details: buildAttemptDetails(testId, answers),
    });
  }),
);

studentRouter.get(
  '/me/attempts/:id',
  apiHandler((req, res) => {
    const user = req.user!;
    const attemptId = parseId(req.params.id, 'Natija');
    const row = get<{
      id: number;
      test_id: number;
      user_id: number;
      score: number;
      total: number;
      answers: string;
      created_at: string;
      test_title: string;
      category: string;
    }>(
      `SELECT a.id, a.test_id, a.user_id, a.score, a.total, a.answers, a.created_at,
              t.title AS test_title, t.category
         FROM attempts a JOIN tests t ON t.id = a.test_id
        WHERE a.id = ?`,
      [attemptId],
    );
    if (!row) throw new HttpError(404, 'Natija topilmadi.');
    if (row.user_id !== user.id && user.role !== 'admin') throw new HttpError(403, 'Bu natijani ko‘rish huquqiga ega emassiz.');
    let answers: Record<string, number> = {};
    try {
      answers = JSON.parse(row.answers);
    } catch {
      answers = {};
    }
    const { user_id: _omit, answers: _raw, ...attempt } = row;
    res.json({
      attempt: { ...attempt, percent: row.total > 0 ? Math.round((row.score / row.total) * 100) : 0 },
      details: buildAttemptDetails(row.test_id, answers),
    });
  }),
);

studentRouter.post(
  '/homework/:id/submit',
  apiHandler((req, res) => {
    const user = req.user!;
    const homeworkId = parseId(req.params.id, 'Vazifa');
    const hw = get<{ id: number; course_id: number }>('SELECT id, course_id FROM homework WHERE id = ?', [homeworkId]);
    if (!hw) throw new HttpError(404, 'Vazifa topilmadi.');
    const enrolled = get<{ id: number }>('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?', [
      user.id,
      hw.course_id,
    ]);
    if (!enrolled) throw new HttpError(403, 'Bu vazifani faqat kursga yozilgan o‘quvchilar topshira oladi.');
    const content = longText(req.body?.content, 3000, 'Javob', 5);
    const existing = get<{ id: number; status: string }>('SELECT id, status FROM submissions WHERE homework_id = ? AND user_id = ?', [
      homeworkId,
      user.id,
    ]);
    if (existing) {
      if (existing.status === 'reviewed') {
        throw new HttpError(409, 'Bu vazifa allaqachon tekshirilgan, qayta topshirish mumkin emas.');
      }
      run("UPDATE submissions SET content = ?, status = 'submitted', submitted_at = datetime('now') WHERE id = ?", [
        content,
        existing.id,
      ]);
      const sub = get('SELECT * FROM submissions WHERE id = ?', [existing.id]);
      res.json({ submission: sub });
      return;
    }
    const result = run('INSERT INTO submissions (homework_id, user_id, content) VALUES (?, ?, ?)', [
      homeworkId,
      user.id,
      content,
    ]);
    res.status(201).json({ submission: get('SELECT * FROM submissions WHERE id = ?', [result.lastId]) });
  }),
);

void int;
