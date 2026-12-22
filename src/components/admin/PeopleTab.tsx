import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, EmptyState, Field, Input, Modal, Select, Spinner } from '../ui';
import { Icon } from '../icons';
import { api, errorMessage } from '../../lib/api';
import type { AdminEnrollment, AdminStudent, AttendanceStats, Course } from '../../lib/types';
import { ConfirmButton, Notice, Panel, Table, Td, Th, fmt } from './parts';

const ENR_LABEL: Record<string, string> = { active: 'Faol', paused: 'To‘xtatilgan', completed: 'Yakunlangan' };
const ENR_TONE: Record<string, 'success' | 'warning' | 'neutral'> = { active: 'success', paused: 'warning', completed: 'neutral' };
const ATT_LABEL: Record<string, string> = { present: 'Qatnashgan', absent: 'Kelmagan', late: 'Kechikkan' };
const ATT_TONE: Record<string, 'success' | 'danger' | 'warning'> = { present: 'success', absent: 'danger', late: 'warning' };

interface AttRow {
  id: number;
  enrollment_id: number;
  date: string;
  status: string;
}

export default function PeopleTab() {
  const [students, setStudents] = useState<AdminStudent[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<AdminEnrollment[] | null>(null);
  const [filter, setFilter] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [newStudent, setNewStudent] = useState('');
  const [newCourse, setNewCourse] = useState('');
  const [addBusy, setAddBusy] = useState(false);

  const [attEnr, setAttEnr] = useState<AdminEnrollment | null>(null);
  const [attRows, setAttRows] = useState<AttRow[] | null>(null);
  const [attStats, setAttStats] = useState<AttendanceStats | null>(null);
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attStatus, setAttStatus] = useState<'present' | 'absent' | 'late'>('present');
  const [attBusy, setAttBusy] = useState(false);
  const [attError, setAttError] = useState<string | null>(null);

  const loadEnrollments = useCallback(async (courseId: string) => {
    try {
      const q = courseId ? `?course_id=${encodeURIComponent(courseId)}` : '';
      const res = await api.get<{ enrollments: AdminEnrollment[] }>(`/admin/enrollments${q}`);
      setEnrollments(res.enrollments);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [s, c] = await Promise.all([
        api.get<{ students: AdminStudent[] }>('/admin/students'),
        api.get<{ courses: Course[] }>('/admin/courses'),
      ]);
      setStudents(s.students);
      setCourses(c.courses);
      await loadEnrollments(filter);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [filter, loadEnrollments]);

  useEffect(() => {
    void load();
  }, [load]);

  const addEnrollment = async () => {
    setNotice(null);
    if (!newStudent || !newCourse) {
      setNotice({ tone: 'error', text: 'O‘quvchi va kursni tanlang.' });
      return;
    }
    setAddBusy(true);
    try {
      await api.post('/admin/enrollments', { user_id: Number(newStudent), course_id: Number(newCourse) });
      setNotice({ tone: 'success', text: 'O‘quvchi kursga yozildi.' });
      setNewStudent('');
      await loadEnrollments(filter);
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    } finally {
      setAddBusy(false);
    }
  };

  const changeStatus = async (id: number, status: string) => {
    setNotice(null);
    try {
      await api.patch(`/admin/enrollments/${id}`, { status });
      setEnrollments((prev) => (prev ? prev.map((e) => (e.id === id ? { ...e, status: status as AdminEnrollment['status'] } : e)) : prev));
      setNotice({ tone: 'success', text: 'Yozilish holati yangilandi.' });
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    }
  };

  const removeEnrollment = async (id: number) => {
    setNotice(null);
    try {
      await api.del(`/admin/enrollments/${id}`);
      setEnrollments((prev) => (prev ? prev.filter((e) => e.id !== id) : prev));
      setNotice({ tone: 'success', text: 'Yozilish o‘chirildi.' });
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    }
  };

  const loadAttendance = useCallback(async (enrollmentId: number) => {
    setAttError(null);
    try {
      const res = await api.get<{ attendance: AttRow[]; stats: AttendanceStats }>(`/admin/enrollments/${enrollmentId}/attendance`);
      setAttRows(res.attendance);
      setAttStats(res.stats);
    } catch (err) {
      setAttError(errorMessage(err));
    }
  }, []);

  const openAttendance = (e: AdminEnrollment) => {
    setAttEnr(e);
    setAttRows(null);
    setAttStats(null);
    setAttError(null);
    void loadAttendance(e.id);
  };

  const saveAttendance = async () => {
    if (!attEnr) return;
    setAttError(null);
    setAttBusy(true);
    try {
      await api.post('/admin/attendance', { enrollment_id: attEnr.id, date: attDate, status: attStatus });
      await loadAttendance(attEnr.id);
      await loadEnrollments(filter);
    } catch (err) {
      setAttError(errorMessage(err));
    } finally {
      setAttBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Panel title="O‘quvchilar" desc="Ro‘yxatdan o‘tgan barcha o‘quvchilar.">
        {error && <p className="text-[13px] text-rose-300">{error}</p>}
        {!students && !error && <Spinner label="Yuklanmoqda…" />}
        {students && students.length === 0 && <EmptyState title="O‘quvchilar yo‘q" text="O‘quvchilar sayt orqali ro‘yxatdan o‘tganda shu ro‘yxatda paydo bo‘ladi." />}
        {students && students.length > 0 && (
          <Table min={560} head={<><Th>O‘quvchi</Th><Th>Email</Th><Th>Telefon</Th><Th>Ro‘yxatdan o‘tgan</Th></>}>
            {students.map((s) => (
              <tr key={s.id} className="border-b border-white/[0.05] last:border-0">
                <Td className="font-semibold text-mist-100">{s.full_name}</Td>
                <Td className="text-mist-300">{s.email}</Td>
                <Td className="whitespace-nowrap text-mist-300">{s.phone || '—'}</Td>
                <Td className="whitespace-nowrap text-[12.5px] text-mist-500">{fmt(s.created_at)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="Yozilishlar va davomat" desc="O‘quvchini kursga biriktiring, holatini boshqaring va davomatni belgilang.">
        <Notice notice={notice} />

        <div className="mb-5 grid gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <Field label="O‘quvchi" htmlFor="en-student">
            <Select id="en-student" value={newStudent} onChange={(e) => setNewStudent(e.target.value)}>
              <option value="">— Tanlang —</option>
              {(students ?? []).map((s) => (
                <option key={s.id} value={String(s.id)}>{s.full_name} ({s.email})</option>
              ))}
            </Select>
          </Field>
          <Field label="Kurs" htmlFor="en-course">
            <Select id="en-course" value={newCourse} onChange={(e) => setNewCourse(e.target.value)}>
              <option value="">— Tanlang —</option>
              {courses.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.title}</option>
              ))}
            </Select>
          </Field>
          <Button size="sm" loading={addBusy} onClick={() => void addEnrollment()}>
            <Icon name="plus" className="h-4 w-4" />
            Yozish
          </Button>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <label htmlFor="en-filter" className="text-[12.5px] font-semibold text-mist-400">
            Kurs bo‘yicha filtr:
          </label>
          <select
            id="en-filter"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              void loadEnrollments(e.target.value);
            }}
            className="rounded-lg border border-white/10 bg-ink-800 px-2.5 py-1.5 text-[12.5px] font-medium text-mist-100 outline-none focus:border-indigo-400"
          >
            <option value="">Barcha kurslar</option>
            {courses.map((c) => (
              <option key={c.id} value={String(c.id)}>{c.title}</option>
            ))}
          </select>
        </div>

        {!enrollments && !error && <Spinner label="Yozilishlar yuklanmoqda…" />}
        {enrollments && enrollments.length === 0 && <EmptyState title="Yozilishlar yo‘q" text="Tanlangan filtr bo‘yicha o‘quvchilar yozilmagan." />}
        {enrollments && enrollments.length > 0 && (
          <Table
            min={820}
            head={
              <>
                <Th>O‘quvchi</Th>
                <Th>Kurs</Th>
                <Th>Davomat</Th>
                <Th>Holat</Th>
                <Th className="text-right">Amallar</Th>
              </>
            }
          >
            {enrollments.map((e) => (
              <tr key={e.id} className="border-b border-white/[0.05] last:border-0">
                <Td>
                  <p className="font-semibold text-mist-100">{e.user.full_name}</p>
                  <p className="text-[12px] text-mist-500">{e.user.email}</p>
                </Td>
                <Td className="text-mist-300">{e.course.title}</Td>
                <Td>
                  <span className="whitespace-nowrap text-[12.5px] text-mist-300">
                    <span className="text-emerald-300">{e.attendance.present}</span> /{' '}
                    <span className="text-amber-300">{e.attendance.late}</span> /{' '}
                    <span className="text-rose-300">{e.attendance.absent}</span>
                  </span>
                  <span className="ml-1.5 text-[11.5px] text-mist-500">({e.attendance.total} yozuv)</span>
                </Td>
                <Td>
                  <select
                    aria-label="Yozilish holati"
                    value={e.status}
                    onChange={(ev) => void changeStatus(e.id, ev.target.value)}
                    className="rounded-lg border border-white/10 bg-ink-800 px-2.5 py-1.5 text-[12.5px] font-medium text-mist-100 outline-none focus:border-indigo-400"
                  >
                    {(['active', 'paused', 'completed'] as const).map((s) => (
                      <option key={s} value={s}>{ENR_LABEL[s]}</option>
                    ))}
                  </select>
                </Td>
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="secondary" size="sm" onClick={() => openAttendance(e)}>
                      <Icon name="calendar" className="h-4 w-4" />
                      Davomat
                    </Button>
                    <ConfirmButton
                      onConfirm={() => removeEnrollment(e.id)}
                      text={`${e.user.full_name}ning «${e.course.title}» kursidan yozilishi, davomati va test natijalari bog‘liqligi o‘chiriladi.`}
                    />
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Modal
        open={attEnr !== null}
        onClose={() => setAttEnr(null)}
        title={attEnr ? `Davomat — ${attEnr.user.full_name}` : 'Davomat'}
        wide
      >
        {attEnr && (
          <div className="space-y-4">
            <p className="text-[13px] text-mist-400">{attEnr.course.title} kursi bo‘yicha davomat yozuvlari.</p>
            {attError && <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-200">{attError}</p>}
            {attStats && (
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { k: 'present', v: attStats.present, c: 'text-emerald-300' },
                  { k: 'late', v: attStats.late, c: 'text-amber-300' },
                  { k: 'absent', v: attStats.absent, c: 'text-rose-300' },
                  { k: 'total', v: attStats.total, c: 'text-white' },
                ].map((s) => (
                  <div key={s.k} className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-2 py-2.5">
                    <p className={`font-display text-lg font-extrabold ${s.c}`}>{s.v}</p>
                    <p className="text-[11.5px] text-mist-400">{s.k === 'total' ? 'Jami' : ATT_LABEL[s.k]}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Field label="Sana" htmlFor="att-date">
                <Input id="att-date" type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} />
              </Field>
              <Field label="Holat" htmlFor="att-status">
                <Select id="att-status" value={attStatus} onChange={(e) => setAttStatus(e.target.value as 'present' | 'absent' | 'late')}>
                  <option value="present">Qatnashgan</option>
                  <option value="late">Kechikkan</option>
                  <option value="absent">Kelmagan</option>
                </Select>
              </Field>
              <Button size="sm" loading={attBusy} disabled={!attDate} onClick={() => void saveAttendance()}>
                Saqlash
              </Button>
            </div>
            {attRows === null && <Spinner label="Yozuvlar yuklanmoqda…" />}
            {attRows && attRows.length === 0 && <p className="text-[13px] text-mist-400">Hali davomat yozuvlari yo‘q.</p>}
            {attRows && attRows.length > 0 && (
              <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {attRows.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[13px]">
                    <span className="text-mist-200">{r.date}</span>
                    <Badge tone={ATT_TONE[r.status] ?? 'neutral'}>{ATT_LABEL[r.status] ?? r.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
