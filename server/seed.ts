import { all, get, run, tx } from './db.js';
import { hashPassword, verifyPassword } from './auth.js';
import { DEFAULT_SETTINGS, type SiteSettings } from './types.js';

export function loadSettings(): SiteSettings {
  const row = get<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['site']);
  if (!row) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.value) as Partial<SiteSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: SiteSettings): void {
  run(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['site', JSON.stringify(settings)],
  );
}

const DEMO_ADMIN_EMAIL = 'admin@ediverse.uz';
const DEMO_ADMIN_PASSWORD = 'Eduverse2026!';
const DEMO_STUDENT_EMAIL = 'student@ediverse.uz';
const DEMO_STUDENT_PASSWORD = 'Student2026!';

export function seed(): void {
  const hasSettings = get('SELECT key FROM settings WHERE key = ?', ['site']);
  if (!hasSettings) saveSettings({ ...DEFAULT_SETTINGS });

  // ---- admin account (env-managed when provided) ----
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD;
  const envConfigured = Boolean(envEmail && envPassword);
  const adminEmail = envConfigured ? envEmail! : DEMO_ADMIN_EMAIL;
  const adminPassword = envConfigured ? envPassword! : DEMO_ADMIN_PASSWORD;

  const existingAdmin = get<{ id: number; password_hash: string; role: string }>(
    'SELECT id, password_hash, role FROM users WHERE email = ?',
    [adminEmail],
  );
  if (existingAdmin) {
    if (existingAdmin.role === 'admin' && !verifyPassword(adminPassword, existingAdmin.password_hash)) {
      run('UPDATE users SET password_hash = ?, role = ? WHERE id = ?', [
        hashPassword(adminPassword),
        'admin',
        existingAdmin.id,
      ]);
    }
  } else if (
    envConfigured &&
    get('SELECT id FROM users WHERE email = ?', [DEMO_ADMIN_EMAIL]) &&
    !get("SELECT id FROM users WHERE role = 'admin'")
  ) {
    // migrating: promote demo admin to env email
    run('UPDATE users SET email = ?, password_hash = ? WHERE email = ? AND role = ?', [
      adminEmail,
      hashPassword(adminPassword),
      DEMO_ADMIN_EMAIL,
      'admin',
    ]);
  } else {
    run('INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, ?)', [
      adminEmail,
      hashPassword(adminPassword),
      'Administrator',
      '',
      'admin',
    ]);
  }

  if (get('SELECT id FROM teachers LIMIT 1')) return;

  // ---- demo content (only on a fresh database) ----
  tx(() => {
    if (!envConfigured) {
      run('INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, ?)', [
        DEMO_STUDENT_EMAIL,
        hashPassword(DEMO_STUDENT_PASSWORD),
        'Demo O‘quvchi',
        '+998 90 123 45 67',
        'student',
      ]);
    }

    const teachers: Array<[string, string, string, string, string, string]> = [
      [
        'Aziza Karimova',
        'IELTS / CEFR ingliz tili',
        '8 yil tajriba',
        'Cambridge CELTA sertifikatiga ega o‘qituvchi. Talabalarni IELTS va CEFR imtihonlariga tizimli tayyorlaydi, har bir o‘quvchining zaif nuqtalarini aniqlab, individual reja tuzadi.',
        'IELTS 8.5 · CELTA',
        '#38bdf8',
      ],
      [
        'Sardor Alimov',
        'Frontend dasturlash (React, TypeScript)',
        '6 yil tajriba',
        'Production darajadagi web-ilovalar ustida ishlagan dasturchi. O‘quvchilarga HTML, CSS, JavaScript va React asoslarini amaliy loyihalar orqali o‘rgatadi.',
        'React · TypeScript · UI',
        '#8b5cf6',
      ],
      [
        'Bekzod Yusupov',
        'Python / Backend (Node.js, Django)',
        '5 yil tajriba',
        'Backend arxitekturasi va API ishlab chiqish bo‘yicha amaliy tajribaga ega mentor. Python va ma’lumotlar bazalari bilan ishlashni o‘rgatadi.',
        'Python · Node.js · SQL',
        '#22d3ee',
      ],
      [
        'Nilufar Rasulova',
        'Matematika — imtihonga tayyorgarlik',
        '9 yil tajriba',
        'Maktab va oliy ta’limga kirish imtihonlariga tayyorlovchi matematika o‘qituvchisi. Murakkab masalalarni sodda tushuntirish uslubi bilan tanilgan.',
        'Matematika · Mantiq',
        '#a78bfa',
      ],
      [
        'Malika Kim',
        'Koreys tili / TOPIK tayyorgarlik',
        '7 yil tajriba',
        'Koreys tili filologiyasi bo‘yicha mutaxassis. Hangul asoslaridan TOPIK imtihoniga qadar bosqichma-bosqich o‘qitadi.',
        'TOPIK II · 6-daraja',
        '#f472b6',
      ],
    ];
    const teacherIds: number[] = teachers.map((t) =>
      run(
        'INSERT INTO teachers (name, specialty, experience, bio, achievements, color) VALUES (?, ?, ?, ?, ?, ?)',
        t as unknown as string[],
      ).lastId,
    );

    const courses: Array<{
      slug: string;
      title: string;
      category: string;
      description: string;
      duration: string;
      price: string;
      schedule: string;
      level: string;
      teacher: number;
    }> = [
      {
        slug: 'ielts-intensive',
        title: 'IELTS Intensive',
        category: 'Ingliz tili',
        description:
          'IELTS imtihonining barcha to‘rt bo‘limi — Listening, Reading, Writing va Speaking — bo‘yicha intensiv tayyorgarlik. Har hafta sinov imtihonlari va individual fikr-mulohazalar.',
        duration: '3 oy',
        price: "450 000 so‘m / oy",
        schedule: 'Dush – Pay – Shan, 18:00 – 20:00',
        level: 'B1 va yuqori',
        teacher: teacherIds[0],
      },
      {
        slug: 'general-english',
        title: 'General English (A1 – B2)',
        category: 'Ingliz tili',
        description:
          'Noldan boshlab kundalik muloqot va grammatikani mustahkamlaydigan amaliy ingliz tili kursi. Har bir daraja oxirida CEFR formatida bilim tekshiriladi.',
        duration: '6 oy',
        price: "350 000 so‘m / oy",
        schedule: 'Dush – Chor – Juma, 16:00 – 17:30',
        level: 'Boshlang‘ich – B2',
        teacher: teacherIds[0],
      },
      {
        slug: 'frontend-dasturlash',
        title: 'Frontend dasturlash',
        category: 'IT',
        description:
          'HTML, CSS, JavaScript va React’ni amaliy loyihalar orqali o‘rganish. Kurs yakunida real portfolio uchun bir nechta tayyor web-ilova bo‘ladi.',
        duration: '6 oy',
        price: "600 000 so‘m / oy",
        schedule: 'Seshanba – Pay – Shanba, 19:00 – 21:00',
        level: "Noldan boshlang‘ich uchun",
        teacher: teacherIds[1],
      },
      {
        slug: 'python-backend',
        title: 'Python va Backend asoslari',
        category: 'IT',
        description:
          'Python sintaksisidan tortib REST API, ma’lumotlar bazasi va serverga joylashtirishgacha. Har bir mavzu kichik amaliy topshiriq bilan mustahkamlanadi.',
        duration: '5 oy',
        price: "600 000 so‘m / oy",
        schedule: 'Dush – Chor – Juma, 19:00 – 21:00',
        level: "Noldan boshlang‘ich uchun",
        teacher: teacherIds[2],
      },
      {
        slug: 'matematika-imtihon',
        title: 'Matematika — imtihonga tayyorgarlik',
        category: 'Matematika',
        description:
          'Maktab va kirish imtihonlari uchun matematikadan tizimli tayyorgarlik: algebra, geometriya, mantiqiy masalalar va test strategiyalari.',
        duration: '8 oy',
        price: "300 000 so‘m / oy",
        schedule: 'Dush – Pay – Shan, 15:00 – 16:30',
        level: '5 – 11-sinf',
        teacher: teacherIds[3],
      },
      {
        slug: 'koreys-tili-topik',
        title: 'Koreys tili — TOPIK tayyorgarlik',
        category: 'Koreys tili',
        description:
          'Hangul alifbosidan boshlab TOPIK I imtihoniga tayyorgarlik. Grammatika, lug‘at va tinglab tushunish bo‘yicha amaliy mashqlar.',
        duration: '6 oy',
        price: "400 000 so‘m / oy",
        schedule: 'Seshanba – Pay – Shanba, 17:00 – 18:30',
        level: 'Boshlang‘ich',
        teacher: teacherIds[4],
      },
    ];
    const courseIds: number[] = courses.map(
      (c) =>
        run(
          `INSERT INTO courses (slug, title, category, description, duration, price, schedule, level, teacher_id, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [c.slug, c.title, c.category, c.description, c.duration, c.price, c.schedule, c.level, c.teacher],
        ).lastId,
    );

    const tests: Array<{
      title: string;
      category: string;
      description: string;
      courseId: number;
      questions: Array<[string, string[], number]>;
    }> = [
      {
        title: 'Ingliz tili: Grammar & Vocabulary',
        category: 'Ingliz tili',
        description: 'A2–B2 darajadagi grammatika va lug‘at bilimini tekshirish uchun qisqa test.',
        courseId: courseIds[1],
        questions: [
          ['She ___ to school every morning.', ['go', 'goes', 'going', 'gone'], 1],
          ["'buy' fe’lining to‘g‘ri o‘tgan zamon shaklini tanlang.", ['buyed', 'bought', 'buys', 'boughted'], 1],
          ['I have lived in Tashkent ___ 2015.', ['since', 'for', 'from', 'at'], 0],
          ['They ___ a new project at the moment.', ['work', 'works', 'are working', 'worked'], 2],
          ['This is ___ book I told you about.', ['a', 'an', 'the', '—'], 2],
          ["'ancient' so‘zining sinonimi qaysi?", ['old', 'modern', 'fast', 'huge'], 0],
        ],
      },
      {
        title: 'Matematika: Asosiy tushunchalar',
        category: 'Matematika',
        description: 'Arifmetika, algebra va geometriya bo‘yicha asosiy bilimlarni sinash.',
        courseId: courseIds[4],
        questions: [
          ['12 × 8 = ?', ['96', '88', '104', '92'], 0],
          ['Tenglamani yeching: x + 15 = 42', ['27', '33', '57', '17'], 0],
          ['2/3 + 1/6 = ?', ['5/6', '1/2', '3/9', '1'], 0],
          ['Uchburchak ichki burchaklari yig‘indisi necha gradus?', ['180°', '270°', '360°', '90°'], 0],
          ['20 sonining 25% i qancha?', ['4', '5', '2.5', '10'], 1],
        ],
      },
      {
        title: 'IT: JavaScript asoslari',
        category: 'IT',
        description: 'JavaScript tilining asosiy tushunchalari: o‘zgaruvchilar, turlar, massivlar.',
        courseId: courseIds[2],
        questions: [
          ['Qaysi kalit so‘z o‘zgarmas qiymat e’lon qiladi?', ['let', 'var', 'const', 'function'], 2],
          ["typeof [] ifodasi nima qaytaradi?", ["'array'", "'object'", "'list'", "'undefined'"], 1],
          ["5 + '5' ifodasining natijasi nima?", ['10', "'55'", 'NaN', 'undefined'], 1],
          ['Qaysi metod massiv oxiriga element qo‘shadi?', ['push()', 'pop()', 'shift()', 'slice()'], 0],
          ['=== operatori nimani tekshiradi?', ['faqat qiymatni', 'qiymat va turini', 'faqat turini', 'hech narsani'], 1],
        ],
      },
      {
        title: 'Koreys tili: Boshlang‘ich daraja',
        category: 'Koreys tili',
        description: 'Hangul, salomlashish va boshlang‘ich so‘zlarni tekshirish uchun test.',
        courseId: courseIds[5],
        questions: [
          ["Koreys tilida 'salom' qanday aytiladi?", ['안녕하세요', '감사합니다', '안녕히 가세요', '잘 먹겠습니다'], 0],
          ["'감사합니다' nimani anglatadi?", ['Yaxshisiz', 'Rahmat', 'Xayr', 'Kechirasiz'], 1],
          ["Qaysi so‘z 'maktab'ni bildiradi?", ['학교', '집', '회사', '병원'], 0],
          ['Koreys alifbosi nima deb ataladi?', ['Hangul', 'Kanji', 'Hiragana', 'Hanja'], 0],
        ],
      },
    ];

    const testIds: number[] = tests.map((t) => {
      const testId = run(
        'INSERT INTO tests (title, category, description, course_id, is_active) VALUES (?, ?, ?, ?, 1)',
        [t.title, t.category, t.description, t.courseId],
      ).lastId;
      t.questions.forEach(([prompt, options, correct], idx) => {
        run('INSERT INTO questions (test_id, prompt, options, correct_index, position) VALUES (?, ?, ?, ?, ?)', [
          testId,
          prompt,
          JSON.stringify(options),
          correct,
          idx,
        ]);
      });
      return testId;
    });

    const today = new Date();
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const plusDays = (n: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() + n);
      return iso(d);
    };

    // demo homework
    const hw1 = run('INSERT INTO homework (course_id, title, description, due_date) VALUES (?, ?, ?, ?)', [
      courseIds[2],
      'Birinchi loyiha: “Shaxsiy portfolio” sahifasi',
      'HTML va CSS yordamida o‘zingizni tanishtiruvchi bir sahifali portfolio yarating. Loyiha havolasini yoki kod matnini yuklang.',
      plusDays(7),
    ]).lastId;
    run('INSERT INTO homework (course_id, title, description, due_date) VALUES (?, ?, ?, ?)', [
      courseIds[0],
      'Writing Task 2: Advantages and disadvantages',
      'So‘nggi sinov imtihonidagi Writing Task 2 mavzusiga 250 so‘zdan kam bo‘lmagan insho yozing.',
      plusDays(5),
    ]);

    // demo inquiries
    run('INSERT INTO inquiries (name, phone, service_type, message, status) VALUES (?, ?, ?, ?, ?)', [
      'Demo mijoz 1',
      '+998 90 111 22 33',
      'IELTS Intensive',
      'IELTS kursiga yozilmoqchiman, guruh jadvali haqida ma’lumot bering. (namunaviy ariza)',
      'new',
    ]);
    run('INSERT INTO inquiries (name, phone, service_type, message, status) VALUES (?, ?, ?, ?, ?)', [
      'Demo mijoz 2',
      '+998 91 444 55 66',
      'Frontend dasturlash',
      'To‘lovni bo‘lib to‘lash imkoni bormi? (namunaviy ariza)',
      'contacted',
    ]);
    run('INSERT INTO inquiries (name, phone, service_type, message, status) VALUES (?, ?, ?, ?, ?)', [
      'Demo mijoz 3',
      '+998 93 777 88 99',
      'Koreys tili — TOPIK tayyorgarlik',
      'Koreys tili bo‘yicha boshlang‘ich guruh qachon ochiladi? (namunaviy ariza)',
      'new',
    ]);

    // demo student activity
    const demoStudent = get<{ id: number }>('SELECT id FROM users WHERE email = ?', [DEMO_STUDENT_EMAIL]);
    if (demoStudent) {
      const enrollmentId = run('INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, ?)', [
        demoStudent.id,
        courseIds[2],
        'active',
      ]).lastId;
      run('INSERT INTO attendance (enrollment_id, date, status) VALUES (?, ?, ?)', [
        enrollmentId,
        plusDays(-14),
        'present',
      ]);
      run('INSERT INTO attendance (enrollment_id, date, status) VALUES (?, ?, ?)', [
        enrollmentId,
        plusDays(-12),
        'present',
      ]);
      run('INSERT INTO attendance (enrollment_id, date, status) VALUES (?, ?, ?)', [
        enrollmentId,
        plusDays(-9),
        'late',
      ]);
      const jsTest = get<{ id: number }>('SELECT id FROM tests WHERE title = ?', ['IT: JavaScript asoslari']);
      if (jsTest) {
        const qs = all<{ id: number; correct_index: number }>(
          'SELECT id, correct_index FROM questions WHERE test_id = ? ORDER BY position, id',
          [jsTest.id],
        );
        const selected = [2, 1, 0, 0, 1]; // 4/5 correct
        const answers: Record<string, number> = {};
        let score = 0;
        qs.forEach((q, i) => {
          const pick = selected[i] ?? null;
          if (pick !== null) answers[String(q.id)] = pick;
          if (pick === q.correct_index) score += 1;
        });
        run('INSERT INTO attempts (test_id, user_id, score, total, answers) VALUES (?, ?, ?, ?, ?)', [
          jsTest.id,
          demoStudent.id,
          score,
          qs.length,
          JSON.stringify(answers),
        ]);
      }
      run('INSERT INTO submissions (homework_id, user_id, content, status) VALUES (?, ?, ?, ?)', [
        hw1,
        demoStudent.id,
        'HTML va CSS yordamida portfolio sahifasini tayyorladim. Havola: https://example.com/portfolio (namunaviy javob)',
        'submitted',
      ]);
    }
  });
}
