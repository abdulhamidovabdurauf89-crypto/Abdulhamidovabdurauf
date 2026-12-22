import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Spinner } from '../ui';
import { Icon } from '../icons';
import { api, errorMessage } from '../../lib/api';
import type { AdminOverview } from '../../lib/types';
import { Panel, StatTile, Table, Td, Th, fmt, percentTone } from './parts';

const INQ_LABEL: Record<string, string> = { new: 'Yangi', contacted: 'Bog‘lanilgan', enrolled: 'Yozilgan', closed: 'Yopilgan' };
const INQ_TONE: Record<string, 'brand' | 'warning' | 'success' | 'neutral'> = { new: 'brand', contacted: 'warning', enrolled: 'success', closed: 'neutral' };

export default function OverviewTab({ onGoInquiries }: { onGoInquiries: () => void }) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api.get<AdminOverview>('/admin/overview'));
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return <Spinner label="Statistika yuklanmoqda…" />;

  const t = data.totals;
  const maxCourse = Math.max(1, ...data.enrollments_by_course.map((c) => c.c));
  const att = data.attendance_summary;
  const attTotal = att.present + att.absent + att.late;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="O‘quvchilar" value={t.students} tone="brand" />
        <StatTile label="Kurslar" value={`${t.courses} (${t.active_courses} faol)`} tone="violet" />
        <StatTile label="O‘qituvchilar" value={t.teachers} tone="green" />
        <StatTile label="Testlar" value={t.tests} tone="amber" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Arizalar (yangi)" value={`${t.inquiries} (${t.new_inquiries})`} />
        <StatTile label="Yozilishlar" value={t.enrollments} />
        <StatTile label="Test urinishlari" value={t.attempts} />
        <StatTile label="Tekshirilmagan vazifalar" value={t.submissions_pending} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Testlar bo‘yicha o‘rtacha natija" desc="Har bir test uchun barcha urinishlarning o‘rtacha foizi.">
          {data.avg_score_by_test.length === 0 ? (
            <p className="text-[13px] text-mist-400">Testlar mavjud emas.</p>
          ) : (
            <ul className="space-y-3">
              {data.avg_score_by_test.map((r) => (
                <li key={r.id}>
                  <div className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="min-w-0 truncate font-medium text-mist-200">{r.title}</span>
                    <span className="shrink-0 tabular-nums text-mist-400">
                      {r.attempts === 0 || r.avg_percent == null ? '—' : `${r.avg_percent}%`} · {r.attempts} urinish
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500"
                      style={{ width: `${Math.max(2, r.avg_percent ?? 0)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Kurslar bo‘yicha yozilishlar" desc="Faol va nofaol barcha kurslar bo‘yicha o‘quvchilar soni.">
          <ul className="space-y-3">
            {data.enrollments_by_course.map((c) => (
              <li key={c.id}>
                <div className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="min-w-0 truncate font-medium text-mist-200">{c.title}</span>
                  <span className="shrink-0 tabular-nums text-mist-400">{c.c} o‘quvchi</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500" style={{ width: `${Math.max(2, (c.c / maxCourse) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-mist-500">Davomat (umumiy)</p>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="font-display text-lg font-extrabold text-emerald-300">{att.present}</p>
                <p className="text-[11.5px] text-mist-400">Qatnashgan</p>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-amber-300">{att.late}</p>
                <p className="text-[11.5px] text-mist-400">Kechikkan</p>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-rose-300">{att.absent}</p>
                <p className="text-[11.5px] text-mist-400">Kelmagan</p>
              </div>
            </div>
            {attTotal > 0 && (
              <p className="mt-2 text-center text-[12px] text-mist-500">
                Umumiy davomat darajasi: {Math.round((att.present / attTotal) * 100)}% ({attTotal} yozuv)
              </p>
            )}
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="So‘nggi arizalar"
          action={
            <button type="button" className="ring-focus rounded-lg text-[13px] font-semibold text-indigo-300 hover:text-indigo-200" onClick={onGoInquiries}>
              Barchasi →
            </button>
          }
        >
          {data.inquiries_recent.length === 0 ? (
            <p className="text-[13px] text-mist-400">Hozircha arizalar yo‘q.</p>
          ) : (
            <ul className="space-y-2.5">
              {data.inquiries_recent.map((q) => (
                <li key={q.id} className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-mist-100">
                      {q.name} <span className="font-normal text-mist-500">· {q.phone}</span>
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[12.5px] text-mist-400">{q.service_type} — {q.message}</p>
                  </div>
                  <Badge tone={INQ_TONE[q.status] ?? 'neutral'}>{INQ_LABEL[q.status] ?? q.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="So‘nggi test natijalari">
          {data.attempts_recent.length === 0 ? (
            <p className="text-[13px] text-mist-400">Hali test ishlangan emas.</p>
          ) : (
            <Table min={380} head={<><Th>O‘quvchi</Th><Th>Test</Th><Th className="text-right">Natija</Th></>}>
              {data.attempts_recent.map((a) => (
                <tr key={a.id} className="border-b border-white/[0.05] last:border-0">
                  <Td>
                    <p className="font-semibold text-mist-100">{a.user_name}</p>
                    <p className="text-[12px] text-mist-500">{fmt(a.created_at)}</p>
                  </Td>
                  <Td className="text-mist-300">{a.test_title}</Td>
                  <Td className="text-right">
                    <span className="font-semibold tabular-nums text-mist-100">{a.score}/{a.total}</span>
                    <Badge tone={percentTone(a.percent)} className="ml-2">{a.percent}%</Badge>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
      </div>

      <Panel title="Yangi ro‘yxatdan o‘tgan o‘quvchilar">
        {data.recent_students.length === 0 ? (
          <p className="text-[13px] text-mist-400">O‘quvchilar hali yo‘q.</p>
        ) : (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {data.recent_students.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon name="user" className="h-4 w-4 shrink-0 text-indigo-300" />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-mist-100">{s.full_name}</p>
                    <p className="truncate text-[12px] text-mist-500">{s.email}</p>
                  </div>
                </div>
                <Badge tone="neutral">{s.c} kurs</Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
