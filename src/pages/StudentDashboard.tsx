import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Avatar, Badge, Button, EmptyState, Logo, Modal, Spinner, cx } from '../components/ui';
import { Icon, categoryIcon } from '../components/icons';
import { TestRunner } from '../components/student/TestRunner';
import { useAuth } from '../lib/auth';
import { api, errorMessage } from '../lib/api';
import type { AttemptDetail, AttemptSummary, HomeworkItem, StudentDashboardData } from '../lib/types';

type Tab = 'umumiy' | 'kurslar' | 'testlar' | 'natijalar' | 'vazifalar';

const TABS: { id: Tab; label: string }[] = [
  { id: 'umumiy', label: 'Umumiy' },
  { id: 'kurslar', label: 'Kurslar' },
  { id: 'testlar', label: 'Testlar' },
  { id: 'natijalar', label: 'Natijalar' },
  { id: 'vazifalar', label: 'Uy vazifalari' },
];

const ENROLL_LABEL: Record<string, string> = { active: 'Faol', paused: 'To‘xtatilgan', completed: 'Yakunlangan' };
const ENROLL_TONE: Record<string, 'success' | 'warning' | 'neutral'> = { active: 'success', paused: 'warning', completed: 'neutral' };
const ATT_LABEL: Record<string, string> = { present: 'Qatnashgan', absent: 'Kelmagan', late: 'Kechikkan' };
const ATT_TONE: Record<string, 'success' | 'danger' | 'warning'> = { present: 'success', absent: 'danger', late: 'warning' };

function fmtDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: 'short', year: 'numeric' });
}

function scoreTone(percent: number): 'success' | 'warning' | 'danger' {
  if (percent >= 75) return 'success';
  if (percent >= 50) return 'warning';
  return 'danger';
}

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('umumiy');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [runnerTestId, setRunnerTestId] = useState<number | null>(null);
  const [runnerTitle, setRunnerTitle] = useState('');

  const [detailAttempt, setDetailAttempt] = useState<{
    attempt: AttemptSummary & { answered?: number };
    details: AttemptDetail[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [hwEditId, setHwEditId] = useState<number | null>(null);
  const [hwText, setHwText] = useState('');
  const [hwBusy, setHwBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.get<StudentDashboardData>('/me/dashboard');
      setData(res);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const enroll = async (courseId: number) => {
    setBusyId(courseId);
    setNotice(null);
    try {
      const res = await api.post<{ already: boolean; enrollment: { course: { title: string } } }>(`/courses/${courseId}/enroll`);
      setNotice({
        tone: 'success',
        text: res.already ? `Siz «${res.enrollment.course.title}» kursiga allaqachon yozilgansiz.` : `«${res.enrollment.course.title}» kursiga muvaffaqiyatli yozildingiz.`,
      });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const openAttempt = async (id: number) => {
    setDetailLoading(true);
    setDetailAttempt(null);
    try {
      const res = await api.get<{ attempt: AttemptSummary & { answered?: number }; details: AttemptDetail[] }>(`/me/attempts/${id}`);
      setDetailAttempt(res);
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    } finally {
      setDetailLoading(false);
    }
  };

  const submitHomework = async (hw: HomeworkItem) => {
    if (hwText.trim().length < 5) {
      setNotice({ tone: 'error', text: 'Javobni kamida 5 belgi bilan yozing.' });
      return;
    }
    setHwBusy(true);
    setNotice(null);
    try {
      await api.post(`/homework/${hw.id}/submit`, { content: hwText.trim() });
      setNotice({ tone: 'success', text: `«${hw.title}» vazifasi topshirildi.` });
      setHwEditId(null);
      setHwText('');
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    } finally {
      setHwBusy(false);
    }
  };

  const onLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const enrolledIds = new Set((data?.enrollments ?? []).map((e) => e.course.id));
  const attempts = data?.attempts ?? [];
  const avgPercent = attempts.length > 0 ? Math.round(attempts.reduce((s, a) => s + a.percent, 0) / attempts.length) : null;
  const attTotal = (data?.enrollments ?? []).reduce(
    (acc, e) => ({
      present: acc.present + e.attendance.present,
      absent: acc.absent + e.attendance.absent,
      late: acc.late + e.attendance.late,
      total: acc.total + e.attendance.total,
    }),
    { present: 0, absent: 0, late: 0, total: 0 },
  );
  const pendingHw = (data?.homeworks ?? []).filter((h) => !h.submission).length;

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute left-[-10%] top-[-15%] h-[420px] w-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,0.2),transparent)] blur-2xl" />
      </div>

      <header className="relative z-10 border-b border-white/[0.07] bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-4">
            <Link to="/" className="ring-focus rounded-xl">
              <Logo />
            </Link>
            <Badge tone="brand" className="hidden sm:inline-flex">
              O‘quvchi kabineti
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2.5 sm:flex">
              <Avatar name={user?.full_name ?? 'O‘quvchi'} size="sm" />
              <span className="max-w-[180px] truncate text-[13px] font-semibold text-mist-100">{user?.full_name}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={onLogout} aria-label="Chiqish">
              <Icon name="logout" className="h-4 w-4" />
              <span className="hidden sm:inline">Chiqish</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Salom, {user?.full_name?.split(' ')[0]}!</h1>
          <p className="text-[14px] text-mist-400">Kurslaringiz, test natijalari va uy vazifalaringizni shu yerda kuzatib boring.</p>
        </div>

        <div className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/[0.08] bg-ink-900/70 p-1.5" role="tablist" aria-label="Kabinet bo‘limlari">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setNotice(null);
              }}
              className={cx(
                'ring-focus shrink-0 rounded-xl px-4 py-2 text-[13px] font-semibold transition-all',
                tab === t.id ? 'bg-gradient-to-r from-brand-500 to-violet-500 text-white shadow-glow' : 'text-mist-400 hover:bg-white/[0.05] hover:text-white',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {notice && (
          <Alert tone={notice.tone} className="mt-5">
            {notice.text}
          </Alert>
        )}

        {error && (
          <Alert tone="error" className="mt-5">
            {error}
            <button type="button" className="ml-2 font-semibold underline" onClick={() => void load()}>
              Qayta urinish
            </button>
          </Alert>
        )}

        {!data && !error && (
          <div className="py-20">
            <Spinner label="Kabinet yuklanmoqda…" />
          </div>
        )}

        {data && tab === 'umumiy' && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {[
                { label: 'Yozilgan kurslar', value: data.enrollments.length, icon: 'book' },
                { label: 'Natijalar', value: attempts.length, icon: 'target' },
                { label: 'O‘rtacha ball', value: avgPercent == null ? '—' : `${avgPercent}%`, icon: 'chart' },
                { label: 'Kutilayotgan vazifa', value: pendingHw, icon: 'file' },
              ].map((s) => (
                <div key={s.label} className="card-surface rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-mist-400">{s.label}</span>
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-500/12 text-indigo-300">
                      <Icon name={s.icon} className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
              <section className="card-surface rounded-3xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold text-white">Mening kurslarim</h2>
                  <Button variant="ghost" size="sm" onClick={() => setTab('kurslar')}>
                    Yangi kurs
                    <Icon name="plus" className="h-4 w-4" />
                  </Button>
                </div>
                {data.enrollments.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="Hozircha kursga yozilmagansiz"
                      text="Kurslar bo‘limidan o‘zingizga mos yo‘nalishni tanlab, bir tugma bilan yozilishingiz mumkin."
                      action={
                        <Button size="sm" onClick={() => setTab('kurslar')}>
                          Kurslarni ko‘rish
                        </Button>
                      }
                    />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {data.enrollments.map((e) => (
                      <li key={e.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[15px] font-bold text-white">{e.course.title}</p>
                            <p className="mt-0.5 text-[12.5px] text-mist-400">
                              {e.course.teacher?.name ?? 'O‘qituvchi tayinlanadi'} · {e.course.duration}
                            </p>
                          </div>
                          <Badge tone={ENROLL_TONE[e.status]}>{ENROLL_LABEL[e.status]}</Badge>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-mist-300">
                          <span className="inline-flex items-center gap-1.5">
                            <Icon name="calendar" className="h-3.5 w-3.5 text-indigo-300" />
                            {e.course.schedule}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Icon name="check" className="h-3.5 w-3.5 text-emerald-300" />
                            Davomat: {e.attendance.present}/{e.attendance.total || 0}
                            {e.attendance.total > 0 && ` (${Math.round((e.attendance.present / e.attendance.total) * 100)}%)`}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <div className="space-y-6">
                <section className="card-surface rounded-3xl p-5 sm:p-6">
                  <h2 className="font-display text-lg font-bold text-white">So‘nggi natijalar</h2>
                  {attempts.length === 0 ? (
                    <p className="mt-3 text-[13px] text-mist-400">Hali test ishlamagansiz. «Testlar» bo‘limidan boshlashingiz mumkin.</p>
                  ) : (
                    <ul className="mt-4 space-y-2.5">
                      {attempts.slice(0, 4).map((a) => (
                        <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-mist-100">{a.test_title}</p>
                            <p className="text-[12px] text-mist-500">{fmtDate(a.created_at)}</p>
                          </div>
                          <Badge tone={scoreTone(a.percent)}>{a.percent}%</Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                  {attempts.length > 0 && (
                    <Button variant="ghost" size="sm" className="mt-3" onClick={() => setTab('natijalar')}>
                      Barcha natijalar
                      <Icon name="arrowRight" className="h-4 w-4" />
                    </Button>
                  )}
                </section>

                <section className="card-surface rounded-3xl p-5 sm:p-6">
                  <h2 className="font-display text-lg font-bold text-white">Davomat</h2>
                  {attTotal.total === 0 ? (
                    <p className="mt-3 text-[13px] text-mist-400">Davomat yozuvlari hali kiritilmagan.</p>
                  ) : (
                    <>
                      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                        {(['present', 'late', 'absent'] as const).map((k) => (
                          <div key={k} className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-2 py-3">
                            <p className="font-display text-xl font-extrabold text-white">{attTotal[k]}</p>
                            <p className="mt-0.5 text-[11.5px] text-mist-400">{ATT_LABEL[k]}</p>
                          </div>
                        ))}
                      </div>
                      <ul className="mt-4 max-h-56 space-y-2 overflow-y-auto pr-1">
                        {data.attendanceLog.slice(0, 12).map((a) => {
                          const enr = data.enrollments.find((e) => e.id === a.enrollment_id);
                          return (
                            <li key={a.id} className="flex items-center justify-between gap-3 text-[13px]">
                              <span className="min-w-0 truncate text-mist-300">
                                {fmtDate(a.date)} · {enr?.course.title ?? 'Kurs'}
                              </span>
                              <Badge tone={ATT_TONE[a.status] ?? 'neutral'}>{ATT_LABEL[a.status] ?? a.status}</Badge>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}

        {data && tab === 'kurslar' && (
          <div className="mt-6">
            <h2 className="font-display text-lg font-bold text-white">Mavjud kurslar</h2>
            <p className="mt-1 text-[13px] text-mist-400">Kursga yoziling — u darhol «Mening kurslarim» bo‘limida paydo bo‘ladi.</p>
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.availableCourses.map((c) => {
                const enrolled = enrolledIds.has(c.id);
                return (
                  <article key={c.id} className="card-surface card-hover flex flex-col rounded-3xl p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-500/12 text-indigo-300">
                        <Icon name={categoryIcon(c.category)} className="h-5 w-5" />
                      </span>
                      <Badge tone={enrolled ? 'success' : 'neutral'}>{enrolled ? 'Yozilgan' : c.category}</Badge>
                    </div>
                    <h3 className="mt-4 font-display text-[17px] font-bold text-white">{c.title}</h3>
                    <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-mist-400">{c.description}</p>
                    <dl className="mt-4 space-y-1.5 text-[12.5px] text-mist-300">
                      <div className="flex gap-2">
                        <dt className="text-mist-500">Davomiyligi:</dt>
                        <dd>{c.duration}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="text-mist-500">Jadval:</dt>
                        <dd>{c.schedule}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="text-mist-500">O‘qituvchi:</dt>
                        <dd>{c.teacher?.name ?? 'Tayinlanadi'}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="text-mist-500">Narx:</dt>
                        <dd className="font-semibold text-mist-100">{c.price}</dd>
                      </div>
                    </dl>
                    <div className="mt-5 flex-1" />
                    <Button
                      variant={enrolled ? 'secondary' : 'primary'}
                      size="sm"
                      className="w-full"
                      disabled={enrolled || busyId === c.id}
                      loading={busyId === c.id}
                      onClick={() => void enroll(c.id)}
                    >
                      {enrolled ? (
                        <>
                          <Icon name="check" className="h-4 w-4" />
                          Yozilgansiz
                        </>
                      ) : (
                        'Kursga yozilish'
                      )}
                    </Button>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {data && tab === 'testlar' && (
          <div className="mt-6">
            <h2 className="font-display text-lg font-bold text-white">Online testlar</h2>
            <p className="mt-1 text-[13px] text-mist-400">Testni yakunlaganingizda natija avtomatik hisoblanadi va xatolar tahlil qilinadi.</p>
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.tests.map((t) => (
                <article key={t.id} className="card-surface card-hover flex flex-col rounded-3xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-violet-500/12 text-violet-300">
                      <Icon name={categoryIcon(t.category)} className="h-5 w-5" />
                    </span>
                    <Badge tone="brand">{t.category}</Badge>
                  </div>
                  <h3 className="mt-4 font-display text-[17px] font-bold text-white">{t.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-mist-400">{t.description}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-mist-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name="file" className="h-3.5 w-3.5 text-indigo-300" />
                      {t.question_count} savol
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name="target" className="h-3.5 w-3.5 text-indigo-300" />
                      {t.attempts_count} urinish
                    </span>
                    {t.best_percent != null && (
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="award" className="h-3.5 w-3.5 text-emerald-300" />
                        Eng yaxshi: {t.best_percent}%
                      </span>
                    )}
                  </div>
                  <div className="mt-5 flex-1" />
                  <Button
                    size="sm"
                    className="w-full"
                    disabled={t.question_count === 0}
                    onClick={() => {
                      setRunnerTitle(t.title);
                      setRunnerTestId(t.id);
                    }}
                  >
                    <Icon name="play" className="h-4 w-4" />
                    {t.attempts_count > 0 ? 'Qayta ishlash' : 'Testni boshlash'}
                  </Button>
                </article>
              ))}
            </div>
          </div>
        )}

        {data && tab === 'natijalar' && (
          <div className="mt-6">
            <h2 className="font-display text-lg font-bold text-white">Natijalar tarixi</h2>
            {attempts.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  title="Hali test natijalari yo‘q"
                  text="Birinchi testni ishlaganingizdan so‘ng natijalar shu yerda saqlanadi."
                  action={
                    <Button size="sm" onClick={() => setTab('testlar')}>
                      Testlarni ko‘rish
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="card-surface mt-5 overflow-x-auto rounded-3xl">
                <table className="w-full min-w-[620px] text-left text-[13.5px]">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[12px] uppercase tracking-wider text-mist-500">
                      <th className="px-5 py-3.5 font-semibold">Test</th>
                      <th className="px-5 py-3.5 font-semibold">Sana</th>
                      <th className="px-5 py-3.5 font-semibold">Natija</th>
                      <th className="px-5 py-3.5 font-semibold">Foiz</th>
                      <th className="px-5 py-3.5 text-right font-semibold">Tahlil</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attempts.map((a) => (
                      <tr key={a.id} className="border-b border-white/[0.05] last:border-0 hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-mist-100">{a.test_title}</p>
                          <p className="text-[12px] text-mist-500">{a.category}</p>
                        </td>
                        <td className="px-5 py-3.5 text-mist-400">{fmtDate(a.created_at)}</td>
                        <td className="px-5 py-3.5 text-mist-200">
                          {a.score} / {a.total}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge tone={scoreTone(a.percent)}>{a.percent}%</Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Button variant="ghost" size="sm" onClick={() => void openAttempt(a.id)}>
                            Ko‘rish
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {data && tab === 'vazifalar' && (
          <div className="mt-6">
            <h2 className="font-display text-lg font-bold text-white">Uy vazifalari</h2>
            <p className="mt-1 text-[13px] text-mist-400">Yozilgan kurslaringiz bo‘yicha vazifalar. Javobni yozib topshiring — o‘qituvchi tekshiradi.</p>
            {data.homeworks.length === 0 ? (
              <div className="mt-5">
                <EmptyState title="Hozircha uy vazifalari yo‘q" text="Kursga yozilganingizdan so‘ng o‘qituvchi vazifalarni shu bo‘limda paydo qiladi." />
              </div>
            ) : (
              <ul className="mt-5 space-y-4">
                {data.homeworks.map((hw) => {
                  const sub = hw.submission;
                  const editing = hwEditId === hw.id;
                  return (
                    <li key={hw.id} className="card-surface rounded-3xl p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-indigo-300">{hw.course_title}</p>
                          <h3 className="mt-1 font-display text-[17px] font-bold text-white">{hw.title}</h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="neutral">
                            <Icon name="calendar" className="h-3.5 w-3.5" />
                            Muddat: {fmtDate(hw.due_date)}
                          </Badge>
                          {sub ? (
                            <Badge tone={sub.status === 'reviewed' ? 'success' : 'warning'}>{sub.status === 'reviewed' ? 'Tekshirilgan' : 'Topshirilgan'}</Badge>
                          ) : (
                            <Badge tone="danger">Topshirilmagan</Badge>
                          )}
                        </div>
                      </div>
                      <p className="mt-3 text-[13.5px] leading-relaxed text-mist-300">{hw.description}</p>

                      {sub && !editing && (
                        <div className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                          <p className="text-[12px] font-semibold uppercase tracking-wider text-mist-500">Sizning javobingiz</p>
                          <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-mist-200">{sub.content}</p>
                          {sub.status === 'reviewed' && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <Badge tone="success">Baho: {sub.grade || 'Qabul qilindi'}</Badge>
                              <span className="text-[12px] text-mist-500">{fmtDate(sub.submitted_at)}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {(!sub || editing) && (
                        <div className="mt-4">
                          <label htmlFor={`hw-${hw.id}`} className="mb-1.5 block text-[12.5px] font-semibold text-mist-300">
                            {editing ? 'Javobni yangilash' : 'Javobingiz'}
                          </label>
                          <textarea
                            id={`hw-${hw.id}`}
                            value={editing && sub ? hwText : hwEditId === hw.id ? hwText : hwText}
                            onChange={(e) => setHwText(e.target.value)}
                            rows={4}
                            placeholder="Javobingizni batafsil yozing…"
                            className="input-base min-h-[110px] w-full resize-y"
                          />
                          <div className="mt-3 flex flex-wrap gap-2.5">
                            <Button size="sm" loading={hwBusy} onClick={() => void submitHomework(hw)}>
                              Topshirish
                            </Button>
                            {sub && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setHwEditId(null);
                                  setHwText('');
                                }}
                              >
                                Bekor qilish
                              </Button>
                            )}
                          </div>
                        </div>
                      )}

                      {sub && sub.status !== 'reviewed' && !editing && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="mt-4"
                          onClick={() => {
                            setHwEditId(hw.id);
                            setHwText(sub.content);
                          }}
                        >
                          <Icon name="edit" className="h-4 w-4" />
                          Javobni tahrirlash
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </main>

      {/* Test runner */}
      <Modal open={runnerTestId !== null} onClose={() => setRunnerTestId(null)} title={runnerTitle || 'Online test'} wide>
        {runnerTestId !== null && (
          <TestRunner
            testId={runnerTestId}
            onExit={() => {
              setRunnerTestId(null);
              void load();
            }}
            onFinished={() => void load()}
          />
        )}
      </Modal>

      {/* Attempt detail */}
      <Modal open={detailAttempt !== null || detailLoading} onClose={() => setDetailAttempt(null)} title="Natija tahlili" wide>
        {detailLoading && <Spinner label="Natija yuklanmoqda…" />}
        {detailAttempt && (
          <div>
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-indigo-500/15 font-display text-lg font-extrabold text-indigo-200">
                {detailAttempt.attempt.percent}%
              </div>
              <div>
                <p className="font-display text-[16px] font-bold text-white">{detailAttempt.attempt.test_title}</p>
                <p className="mt-0.5 text-[13px] text-mist-400">
                  {detailAttempt.attempt.score} / {detailAttempt.attempt.total} to‘g‘ri · {fmtDate(detailAttempt.attempt.created_at)}
                </p>
              </div>
            </div>
            <ol className="mt-4 space-y-3">
              {detailAttempt.details.map((d, i) => (
                <li key={d.question_id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={cx(
                        'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full',
                        d.is_correct ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300',
                      )}
                    >
                      <Icon name={d.is_correct ? 'check' : 'close'} className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold leading-snug text-mist-100">
                        {i + 1}. {d.prompt}
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {d.options.map((opt, idx) => {
                          const isCorrect = d.correct_index === idx;
                          const isSelected = d.selected === idx;
                          return (
                            <div
                              key={idx}
                              className={cx(
                                'rounded-lg px-3 py-1.5 text-[13px]',
                                isCorrect && 'bg-emerald-500/12 text-emerald-200',
                                !isCorrect && isSelected && 'bg-rose-500/12 text-rose-200',
                                !isCorrect && !isSelected && 'text-mist-400',
                              )}
                            >
                              {opt}
                              {isCorrect && <span className="ml-2 text-[11px] font-semibold">— to‘g‘ri</span>}
                              {isSelected && !isCorrect && <span className="ml-2 text-[11px] font-semibold">— siz tanladingiz</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </Modal>
    </div>
  );
}
