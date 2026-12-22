import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, EmptyState, Field, Input, Modal, Select, Spinner, Textarea } from '../ui';
import { Icon } from '../icons';
import { api, errorMessage } from '../../lib/api';
import type { AdminHomework, Course, Submission } from '../../lib/types';
import { ConfirmButton, Notice, Panel, Table, Td, Th, fmt } from './parts';

export default function HomeworkTab() {
  const [items, setItems] = useState<AdminHomework[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [busy, setBusy] = useState(false);

  const [subHw, setSubHw] = useState<AdminHomework | null>(null);
  const [subs, setSubs] = useState<Submission[] | null>(null);
  const [subError, setSubError] = useState<string | null>(null);
  const [gradeDraft, setGradeDraft] = useState<Record<number, string>>({});
  const [gradeBusy, setGradeBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [h, c] = await Promise.all([
        api.get<{ homework: AdminHomework[] }>('/admin/homework'),
        api.get<{ courses: Course[] }>('/admin/courses'),
      ]);
      setItems(h.homework);
      setCourses(c.courses);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    setNotice(null);
    setBusy(true);
    try {
      await api.post('/admin/homework', {
        course_id: courseId ? Number(courseId) : 0,
        title: title.trim(),
        description: description.trim(),
        due_date: dueDate,
      });
      setNotice({ tone: 'success', text: 'Uy vazifasi qo‘shildi.' });
      setTitle('');
      setDescription('');
      setDueDate('');
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    setNotice(null);
    try {
      await api.del(`/admin/homework/${id}`);
      setNotice({ tone: 'success', text: 'Vazifa o‘chirildi.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    }
  };

  const loadSubs = useCallback(async (hwId: number) => {
    setSubError(null);
    setSubs(null);
    try {
      const res = await api.get<{ submissions: Submission[] }>(`/admin/homework/${hwId}/submissions`);
      setSubs(res.submissions);
      const draft: Record<number, string> = {};
      for (const s of res.submissions) draft[s.id] = s.grade ?? '';
      setGradeDraft(draft);
    } catch (err) {
      setSubError(errorMessage(err));
    }
  }, []);

  const openSubs = (h: AdminHomework) => {
    setSubHw(h);
    void loadSubs(h.id);
  };

  const grade = async (s: Submission, status: 'submitted' | 'reviewed') => {
    setSubError(null);
    setGradeBusy(s.id);
    try {
      await api.patch(`/admin/submissions/${s.id}`, { grade: (gradeDraft[s.id] ?? '').trim(), status });
      if (subHw) await loadSubs(subHw.id);
      await load();
    } catch (err) {
      setSubError(errorMessage(err));
    } finally {
      setGradeBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <Panel title="Yangi uy vazifasi" desc="Vazifa tanlangan kursga yozilgan barcha o‘quvchilarga ko‘rinadi.">
        <Notice notice={notice} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.3fr_160px_auto] lg:items-end">
          <Field label="Kurs" htmlFor="hw-course">
            <Select id="hw-course" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              <option value="">— Tanlang —</option>
              {courses.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.title}</option>
              ))}
            </Select>
          </Field>
          <Field label="Vazifa nomi" htmlFor="hw-title">
            <Input id="hw-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Essay: My future profession" maxLength={150} />
          </Field>
          <Field label="Muddat" htmlFor="hw-due">
            <Input id="hw-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
          <Button size="sm" loading={busy} disabled={!courseId || title.trim().length < 3} onClick={() => void create()}>
            <Icon name="plus" className="h-4 w-4" />
            Qo‘shish
          </Button>
        </div>
        <div className="mt-3">
          <Field label="Tavsif / topshiriq matni" htmlFor="hw-desc">
            <Textarea id="hw-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={2000} placeholder="O‘quvchiga aniq topshiriq bering…" />
          </Field>
        </div>
      </Panel>

      <Panel title="Uy vazifalari" desc="Topshiriqlar va tekshirilmagan javoblar.">
        {error && <p className="text-[13px] text-rose-300">{error}</p>}
        {!items && !error && <Spinner label="Yuklanmoqda…" />}
        {items && items.length === 0 && <EmptyState title="Uy vazifalari yo‘q" text="Yuqoridagi forma orqali birinchi vazifani qo‘shing." />}
        {items && items.length > 0 && (
          <Table
            min={760}
            head={
              <>
                <Th>Vazifa</Th>
                <Th>Kurs</Th>
                <Th>Muddat</Th>
                <Th>Topshiriqlar</Th>
                <Th className="text-right">Amallar</Th>
              </>
            }
          >
            {items.map((h) => (
              <tr key={h.id} className="border-b border-white/[0.05] last:border-0">
                <Td>
                  <p className="font-semibold text-mist-100">{h.title}</p>
                  <p className="mt-0.5 line-clamp-1 max-w-[300px] text-[12px] text-mist-500">{h.description}</p>
                </Td>
                <Td className="text-mist-300">{h.course_title}</Td>
                <Td className="whitespace-nowrap text-[12.5px] text-mist-400">{h.due_date ? fmt(h.due_date) : 'Belgilanmagan'}</Td>
                <Td>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="neutral">{h.submissions_count} javob</Badge>
                    {h.pending_count > 0 && <Badge tone="warning">{h.pending_count} tekshirilmagan</Badge>}
                  </div>
                </Td>
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="secondary" size="sm" onClick={() => openSubs(h)}>
                      <Icon name="file" className="h-4 w-4" />
                      Javoblar
                    </Button>
                    <ConfirmButton onConfirm={() => remove(h.id)} text={`«${h.title}» vazifasi va unga topshirilgan javoblar o‘chiriladi.`} />
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Modal open={subHw !== null} onClose={() => setSubHw(null)} title={subHw ? `Topshiriqlar — ${subHw.title}` : 'Topshiriqlar'} wide>
        {subHw && (
          <div className="space-y-4">
            {subHw.description && <p className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-[13px] leading-relaxed text-mist-300">{subHw.description}</p>}
            {subError && <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-200">{subError}</p>}
            {subs === null && <Spinner label="Javoblar yuklanmoqda…" />}
            {subs && subs.length === 0 && <p className="text-[13px] text-mist-400">Hali hech kim bu vazifani topshirmagan.</p>}
            {subs && subs.length > 0 && (
              <ul className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                {subs.map((s) => (
                  <li key={s.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-semibold text-white">{s.user_name}</p>
                        <p className="text-[12px] text-mist-500">{fmt(s.submitted_at)}</p>
                      </div>
                      <Badge tone={s.status === 'reviewed' ? 'success' : 'warning'}>{s.status === 'reviewed' ? 'Tekshirilgan' : 'Kutilmoqda'}</Badge>
                    </div>
                    <p className="mt-2.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-mist-200">{s.content}</p>
                    <div className="mt-3 flex flex-wrap items-end gap-2.5">
                      <Field label="Baho" htmlFor={`grade-${s.id}`} className="w-[160px]">
                        <Input
                          id={`grade-${s.id}`}
                          value={gradeDraft[s.id] ?? ''}
                          onChange={(e) => setGradeDraft((d) => ({ ...d, [s.id]: e.target.value }))}
                          placeholder="Masalan: 9/10"
                          maxLength={20}
                        />
                      </Field>
                      <Button size="sm" variant="secondary" loading={gradeBusy === s.id} onClick={() => void grade(s, 'submitted')}>
                        Kutilmoqda
                      </Button>
                      <Button size="sm" loading={gradeBusy === s.id} onClick={() => void grade(s, 'reviewed')}>
                        <Icon name="check" className="h-4 w-4" />
                        Tekshirildi
                      </Button>
                    </div>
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
