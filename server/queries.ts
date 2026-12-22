import { all, get } from './db.js';

export interface CoursePublic {
  id: number;
  slug: string;
  title: string;
  category: string;
  description: string;
  duration: string;
  price: string;
  schedule: string;
  level: string;
  is_active: boolean;
  teacher: { id: number; name: string; specialty: string; experience: string; color: string } | null;
}

interface RawCourse {
  id: number;
  slug: string;
  title: string;
  category: string;
  description: string;
  duration: string;
  price: string;
  schedule: string;
  level: string;
  is_active: number;
  teacher_id: number | null;
  teacher_name: string | null;
  teacher_specialty: string | null;
  teacher_experience: string | null;
  teacher_color: string | null;
}

const COURSE_SELECT = `
  SELECT c.id, c.slug, c.title, c.category, c.description, c.duration, c.price, c.schedule, c.level,
         c.is_active, c.teacher_id, t.name AS teacher_name, t.specialty AS teacher_specialty,
         t.experience AS teacher_experience, t.color AS teacher_color
    FROM courses c LEFT JOIN teachers t ON t.id = c.teacher_id
`;

export function mapCourse(r: RawCourse): CoursePublic {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    category: r.category,
    description: r.description,
    duration: r.duration,
    price: r.price,
    schedule: r.schedule,
    level: r.level,
    is_active: Boolean(r.is_active),
    teacher:
      r.teacher_id && r.teacher_name
        ? {
            id: r.teacher_id,
            name: r.teacher_name,
            specialty: r.teacher_specialty ?? '',
            experience: r.teacher_experience ?? '',
            color: r.teacher_color ?? '#38bdf8',
          }
        : null,
  };
}

export function listCourses(opts: { onlyActive?: boolean; category?: string } = {}): CoursePublic[] {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.onlyActive) where.push('c.is_active = 1');
  if (opts.category) {
    where.push('c.category = ?');
    params.push(opts.category);
  }
  const sql = `${COURSE_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY c.id`;
  return all<RawCourse>(sql, params).map(mapCourse);
}

export function getCourse(id: number): CoursePublic | undefined {
  const row = get<RawCourse>(`${COURSE_SELECT} WHERE c.id = ?`, [id]);
  return row ? mapCourse(row) : undefined;
}

export function getCourseBySlug(slug: string): CoursePublic | undefined {
  const row = get<RawCourse>(`${COURSE_SELECT} WHERE c.slug = ?`, [slug]);
  return row ? mapCourse(row) : undefined;
}

export function listTeachers() {
  return all<{
    id: number;
    name: string;
    specialty: string;
    experience: string;
    bio: string;
    achievements: string;
    color: string;
  }>('SELECT id, name, specialty, experience, bio, achievements, color FROM teachers ORDER BY id');
}

export interface TestSummary {
  id: number;
  title: string;
  category: string;
  description: string;
  course_id: number | null;
  course_title: string | null;
  is_active: boolean;
  question_count: number;
}

export function listTests(opts: { onlyActive?: boolean; withInactive?: boolean } = {}): TestSummary[] {
  const where = opts.onlyActive ? 'WHERE t.is_active = 1' : '';
  type Row = Omit<TestSummary, 'is_active'> & { is_active: number };
  return all<Row>(
    `SELECT t.id, t.title, t.category, t.description, t.course_id, t.is_active,
            c.title AS course_title,
            (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id) AS question_count
       FROM tests t LEFT JOIN courses c ON c.id = t.course_id
       ${where}
      ORDER BY t.id`,
  ).map((t) => ({ ...t, is_active: Boolean(t.is_active) }));
}

export interface QuestionRow {
  id: number;
  test_id: number;
  prompt: string;
  options: string;
  correct_index: number;
  position: number;
}

export function testQuestions(testId: number): QuestionRow[] {
  return all<QuestionRow>(
    'SELECT id, test_id, prompt, options, correct_index, position FROM questions WHERE test_id = ? ORDER BY position, id',
    [testId],
  );
}

export interface AttemptDetail {
  question_id: number;
  prompt: string;
  options: string[];
  selected: number | null;
  correct_index: number;
  is_correct: boolean;
}

export function buildAttemptDetails(testId: number, answers: Record<string, number>): AttemptDetail[] {
  return testQuestions(testId).map((q) => {
    const raw = answers[String(q.id)];
    const selected = typeof raw === 'number' && Number.isInteger(raw) ? raw : null;
    let options: string[] = [];
    try {
      options = JSON.parse(q.options);
    } catch {
      options = [];
    }
    return {
      question_id: q.id,
      prompt: q.prompt,
      options,
      selected,
      correct_index: q.correct_index,
      is_correct: selected === q.correct_index,
    };
  });
}

export function attendanceStats(enrollmentId: number): {
  present: number;
  absent: number;
  late: number;
  total: number;
} {
  const rows = all<{ status: string; c: number }>(
    'SELECT status, COUNT(*) AS c FROM attendance WHERE enrollment_id = ? GROUP BY status',
    [enrollmentId],
  );
  const out = { present: 0, absent: 0, late: 0, total: 0 };
  for (const r of rows) {
    if (r.status === 'present') out.present = r.c;
    if (r.status === 'absent') out.absent = r.c;
    if (r.status === 'late') out.late = r.c;
    out.total += r.c;
  }
  return out;
}

export function slugify(input: string): string {
  const map: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y',
    к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
    х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
    ʻ: '', ʼ: '', '‘': '', '’': '',
  };
  let s = input.toLowerCase();
  s = s
    .split('')
    .map((ch) => (ch in map ? map[ch] : ch))
    .join('');
  s = s
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return s || 'kurs';
}

export function uniqueSlug(base: string, excludeId?: number): string {
  let slug = slugify(base);
  let i = 2;
  for (;;) {
    const row = get<{ id: number }>('SELECT id FROM courses WHERE slug = ?', [slug]);
    if (!row || (excludeId && row.id === excludeId)) return slug;
    slug = `${slugify(base)}-${i++}`;
  }
}
