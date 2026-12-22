import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Logo, Spinner, cx } from '../components/ui';
import { Icon } from '../components/icons';
import { useAuth } from '../lib/auth';
import OverviewTab from '../components/admin/OverviewTab';
import InquiriesTab from '../components/admin/InquiriesTab';
import CoursesTab from '../components/admin/CoursesTab';
import TeachersTab from '../components/admin/TeachersTab';
import TestsTab from '../components/admin/TestsTab';
import PeopleTab from '../components/admin/PeopleTab';
import HomeworkTab from '../components/admin/HomeworkTab';
import ContentTab from '../components/admin/ContentTab';

type TabKey = 'overview' | 'inquiries' | 'courses' | 'teachers' | 'tests' | 'people' | 'homework' | 'content';

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: 'overview', label: 'Boshqaruv paneli', icon: 'chart' },
  { key: 'inquiries', label: 'Murojaatlar', icon: 'chat' },
  { key: 'courses', label: 'Kurslar', icon: 'book' },
  { key: 'teachers', label: 'O‘qituvchilar', icon: 'users' },
  { key: 'tests', label: 'Testlar', icon: 'file' },
  { key: 'people', label: 'O‘quvchilar', icon: 'user' },
  { key: 'homework', label: 'Uy vazifalari', icon: 'target' },
  { key: 'content', label: 'Sayt kontenti', icon: 'edit' },
];

export default function AdminDashboard() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initial = (location.state as { tab?: TabKey } | null)?.tab;
  const [tab, setTab] = useState<TabKey>(initial && TABS.some((t) => t.key === initial) ? initial : 'overview');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    document.title = 'Admin panel — EDUVERSE';
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950">
        <Spinner label="Tekshirilmoqda…" />
      </div>
    );
  }
  if (!user) return <Navigate to="/kirish" replace state={{ from: '/admin' }} />;
  if (user.role !== 'admin') return <Navigate to="/kabinet" replace />;

  const onLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-ink-950 text-mist-100">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-grid opacity-[0.35]" />
      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 lg:flex-row lg:px-8">
        {/* Sidebar */}
        <aside className="lg:sticky lg:top-6 lg:h-fit lg:w-64 lg:shrink-0">
          <div className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-4 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2 px-1">
              <Link to="/" className="ring-focus rounded-xl" aria-label="Saytga qaytish">
                <Logo compact />
              </Link>
              <span className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                Admin
              </span>
            </div>
            <nav aria-label="Admin bo‘limlari" className="mt-4 grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  aria-current={tab === t.key ? 'page' : undefined}
                  className={cx(
                    'ring-focus flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition-colors',
                    tab === t.key
                      ? 'bg-gradient-to-r from-indigo-500/25 to-violet-500/10 text-white shadow-[inset_0_0_0_1px_rgba(129,140,248,0.35)]'
                      : 'text-mist-400 hover:bg-white/[0.05] hover:text-mist-100',
                  )}
                >
                  <Icon name={t.icon} className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </nav>
            <div className="mt-4 border-t border-white/[0.06] pt-4 px-1">
              <p className="truncate text-[13px] font-semibold text-white">{user.full_name}</p>
              <p className="truncate text-[12px] text-mist-500">{user.email}</p>
              <div className="mt-3 flex flex-col gap-1.5">
                <Link
                  to="/"
                  className="ring-focus flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-mist-400 transition-colors hover:bg-white/[0.05] hover:text-white"
                >
                  <Icon name="globe" className="h-4 w-4" />
                  Saytga o‘tish
                </Link>
                <button
                  type="button"
                  onClick={() => void onLogout()}
                  className="ring-focus flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-rose-300/80 transition-colors hover:bg-rose-500/10 hover:text-rose-200"
                >
                  <Icon name="logout" className="h-4 w-4" />
                  Chiqish
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Content */}
        <main className="min-w-0 flex-1 space-y-6">
          <header>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              {TABS.find((t) => t.key === tab)?.label}
            </h1>
            <p className="mt-1 text-[13.5px] text-mist-400">EDUVERSE boshqaruv tizimi — barcha ma’lumotlar real vaqtdagi bazadan olinadi.</p>
          </header>

          {tab === 'overview' && (
            <OverviewTab
              key={refreshKey}
              onGoInquiries={() => {
                setTab('inquiries');
              }}
            />
          )}
          {tab === 'inquiries' && <InquiriesTab />}
          {tab === 'courses' && <CoursesTab onChanged={() => setRefreshKey((k) => k + 1)} />}
          {tab === 'teachers' && <TeachersTab />}
          {tab === 'tests' && <TestsTab onChanged={() => setRefreshKey((k) => k + 1)} />}
          {tab === 'people' && <PeopleTab />}
          {tab === 'homework' && <HomeworkTab />}
          {tab === 'content' && <ContentTab onChanged={() => setRefreshKey((k) => k + 1)} />}
        </main>
      </div>
    </div>
  );
}
