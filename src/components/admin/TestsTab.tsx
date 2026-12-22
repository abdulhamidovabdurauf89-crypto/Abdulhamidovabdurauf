import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, EmptyState, Field, Input, Modal, Select, Spinner, Textarea } from '../ui';
import { Icon } from '../icons';
import { api, errorMessage } from '../../lib/api';
import type { AdminQuestion, Course, TestSummary } from '../../lib/types';
import { ConfirmButton, Notice, Panel, Table, Td, Th } from './parts';

interface TestForm {
  title: string;
  category: string;
  description: string;
  course_id: string;
  is_active: boolean;
}

const EMPTY_TEST: TestForm = { title: '', category: 'Ingliz tili', description: '', course_id: '', is_active: true };
const CATEGORIES = ['Ingliz tili', 'IT', 'Matematika', 'Koreys tili'];

interface QForm {
  prompt: string;
  options: string[];
  correct_index: number;
}

const EMPTY_Q: QForm = { prompt: '', options: ['', '', '', ''], correct_index: 0 };

export default function TestsTab({ onChanged }: { onChanged?: () => void }) {
  const [items, setItems] = useState<TestSummary[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [editing, setEditing] = useState<TestSummary | 'new' | null>(null);
  const [form, setForm] = useState<TestForm>(EMPTY_TEST);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [qTest, setQTest] = useState<TestSummary | null>(null);
  const [questions, setQuestions] = useState<AdminQuestion[] | null>(null);
  const [qError, setQError] = useState<string | null>(null);
  const [qForm, setQForm] = useState<QForm>(EMPTY_Q);
  const [qSaving, setQSaving] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [t, c] = await Promise.all([
        api.get<{ tests: TestSummary[] }>('/admin/tests'),
        api.get<{ courses: Course[] }>('/admin/courses'),
      ]);
      setItems(t.tests);
      setCourses(c.courses);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const loadQuestions = useCallback(async (testId: number) => {
    setQError(null);
    setQuestions(null);
    try {
      const res = await api.get<{ questions: AdminQuestion[] }>(`/admin/tests/${testId}`);
      setQuestions(res.questions);
    } catch (err) {
      setQError(errorMessage(err));
    }
  }, []);

  const openQuestions = (t: TestSummary) => {
    setQTest(t);
    setQForm(EMPTY_Q);
    void loadQuestions(t.id);
  };

  const openNew = () => {
    setForm(EMPTY_TEST);
    setFormError(null);
    setEditing('new');
  };

  const openEdit = (t: TestSummary) => {
    setForm({
      title: t.title,
      category: t.category,
      description: t.description ?? '',
      course_id: t.course_id ? String(t.course_id) : '',
      is_active: !!t.is_active,
    });
    setFormError(null);
    setEditing(t);
  };

  const save = async () => {
    setFormError(null);
    setSaving(true);
    const payload = { ...form, course_id: form.course_id ? Number(form.course_id) : null };
    try {
      if (editing === 'new') {
        await api.post('/admin/tests', payload);
        setNotice({ tone: 'success', text: 'Test yaratildi. Endi savollarni qo‘shing.' });
      } else if (editing) {
        await api.put(`/admin/tests/${editing.id}`, payload);
        setNotice({ tone: 'success', text: 'Test yangilandi.' });
      }
      setEditing(null);
      await load();
      onChanged?.();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    setNotice(null);
    try {
      await api.del(`/admin/tests/${id}`);
      setNotice({ tone: 'success', text: 'Test o‘chirildi.' });
      await load();
      onChanged?.();
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    }
  };

  const addQuestion = async () => {
    if (!qTest) return;
    setQError(null);
    setQSaving(true);
    try {
      await api.post(`/admin/tests/${qTest.id}/questions`, {
        prompt: qForm.prompt,
        options: qForm.options,
        correct_index: qForm.correct_index,
      });
      setQForm(EMPTY_Q);
      await loadQuestions(qTest.id);
      await load();
      onChanged?.();
    } catch (err) {
      setQError(errorMessage(err));
    } finally {
      setQSaving(false);
    }
  };

  const removeQuestion = async (qid: number) => {
    if (!qTest) return;
    setQError(null);
    try {
      await api.del(`/admin/questions/${qid}`);
      await loadQuestions(qTest.id);
      await load();
      onChanged?.();
    } catch (err) {
      setQError(errorMessage(err));
    }
  };

  const setF = (k: keyof TestForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const activeCount = questions?.length ?? 0;
  const filledOptions = qForm.options.filter((o) => o.trim().length > 0).length;

  return (
    <Panel
      title="Testlar va savollar"
      desc="Online testlar. Savollar variantlari bilan kiritiladi va serverda avtomatik baholanadi."
      action={
        <Button size="sm" onClick={openNew}>
          <Icon name="plus" className="h-4 w-4" />
          Yangi test
        </Button>
      }
    >
      <Notice notice={notice} />
      {error && <p className="text-[13px] text-rose-300">{error}</p>}
      {!items && !error && <Spinner label="Yuklanmoqda…" />}
      {items && items.length === 0 && <EmptyState title="Testlar yo‘q" text="Birinchi testni yaratib, savollar qo‘shing." />}
      {items && items.length > 0 && (
        <Table
          min={760}
          head={
            <>
              <Th>Test</Th>
              <Th>Yo‘nalish</Th>
              <Th>Kurs</Th>
              <Th>Savollar</Th>
              <Th>Holat</Th>
              <Th className="text-right">Amallar</Th>
            </>
          }
        >
          {items.map((t) => (
            <tr key={t.id} className="border-b border-white/[0.05] last:border-0">
              <Td>
                <p className="font-semibold text-mist-100">{t.title}</p>
                <p className="mt-0.5 line-clamp-1 text-[12px] text-mist-500">{t.description}</p>
              </Td>
              <Td>
                <Badge tone="brand">{t.category}</Badge>
              </Td>
              <Td className="text-mist-300">{t.course_title ?? '—'}</Td>
              <Td>
                <Badge tone={t.question_count > 0 ? 'success' : 'warning'}>{t.question_count} ta</Badge>
              </Td>
              <Td>
                <Badge tone={t.is_active ? 'success' : 'neutral'}>{t.is_active ? 'Faol' : 'Nofaol'}</Badge>
              </Td>
              <Td className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button variant="secondary" size="sm" onClick={() => openQuestions(t)}>
                    <Icon name="file" className="h-4 w-4" />
                    Savollar
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(t)}>
                    <Icon name="edit" className="h-4 w-4" />
                    <span className="hidden xl:inline">Tahrirlash</span>
                  </Button>
                  <ConfirmButton onConfirm={() => remove(t.id)} text={`«${t.title}» testi, savollari va urinish natijalari o‘chiriladi.`} />
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      {/* Test form */}
      <Modal open={editing !== null} onClose={() => !saving && setEditing(null)} title={editing === 'new' ? 'Yangi test' : 'Testni tahrirlash'} wide>
        <div className="space-y-4">
          {formError && <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-200">{formError}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Test nomi" htmlFor="ts-title">
              <Input id="ts-title" value={form.title} onChange={setF('title')} placeholder="Ingliz tili — Boshlang‘ich daraja" maxLength={100} />
            </Field>
            <Field label="Yo‘nalish" htmlFor="ts-cat">
              <Select id="ts-cat" value={form.category} onChange={setF('category')}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Bog‘langan kurs" htmlFor="ts-course" hint="Majburiy emas — test umumiy bo‘lishi mumkin">
            <Select id="ts-course" value={form.course_id} onChange={setF('course_id')}>
              <option value="">— Umumiy test —</option>
              {courses.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.title}</option>
              ))}
            </Select>
          </Field>
          <Field label="Tavsif" htmlFor="ts-desc">
            <Textarea id="ts-desc" value={form.description} onChange={setF('description')} rows={3} maxLength={500} placeholder="Test nimani tekshiradi?" />
          </Field>
          <label className="flex items-center gap-2.5 text-[13.5px] text-mist-200">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="h-4 w-4 rounded border-white/20 bg-ink-800 accent-indigo-500"
            />
            O‘quvchilarga faol ko‘rinsin
          </label>
          <div className="flex justify-end gap-2.5">
            <Button variant="ghost" size="sm" disabled={saving} onClick={() => setEditing(null)}>
              Bekor qilish
            </Button>
            <Button size="sm" loading={saving} onClick={() => void save()}>
              Saqlash
            </Button>
          </div>
        </div>
      </Modal>

      {/* Questions manager */}
      <Modal
        open={qTest !== null}
        onClose={() => setQTest(null)}
        title={qTest ? `Savollar — ${qTest.title}` : 'Savollar'}
        wide
      >
        <div className="space-y-5">
          {qError && <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-200">{qError}</p>}

          <div>
            <p className="mb-2 text-[12.5px] font-semibold uppercase tracking-wider text-mist-500">Mavjud savollar ({activeCount})</p>
            {questions === null && !qError && <Spinner label="Savollar yuklanmoqda…" />}
            {questions && questions.length === 0 && (
              <p className="rounded-xl border border-dashed border-white/10 px-4 py-5 text-center text-[13px] text-mist-400">
                Bu testda hali savollar yo‘q. Quyidagi forma orqali birinchi savolni qo‘shing.
              </p>
            )}
            {questions && questions.length > 0 && (
              <ol className="max-h-[300px] space-y-3 overflow-y-auto pr-1">
                {questions.map((q, i) => (
                  <li key={q.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[13.5px] font-semibold leading-snug text-mist-100">
                        {i + 1}. {q.prompt}
                      </p>
                      <ConfirmButton onConfirm={() => removeQuestion(q.id)} text="Savol testdan o‘chiriladi." />
                    </div>
                    <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                      {q.options.map((o, idx) => (
                        <li
                          key={idx}
                          className={
                            idx === q.correct_index
                              ? 'rounded-lg bg-emerald-500/12 px-2.5 py-1 text-[12.5px] text-emerald-200'
                              : 'rounded-lg px-2.5 py-1 text-[12.5px] text-mist-400'
                          }
                        >
                          {String.fromCharCode(65 + idx)}. {o}
                          {idx === q.correct_index && ' ✓'}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="mb-3 text-[13px] font-bold text-white">Yangi savol qo‘shish</p>
            <div className="space-y-3">
              <Field label="Savol matni" htmlFor="q-prompt">
                <Textarea
                  id="q-prompt"
                  value={qForm.prompt}
                  onChange={(e) => setQForm((f) => ({ ...f, prompt: e.target.value }))}
                  rows={2}
                  maxLength={500}
                  placeholder="Masalan: Choose the correct form: She ___ to school every day."
                />
              </Field>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {qForm.options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-mist-400" title="To‘g‘ri javob">
                      <input
                        type="radio"
                        name="correct"
                        checked={qForm.correct_index === idx}
                        onChange={() => setQForm((f) => ({ ...f, correct_index: idx }))}
                        className="h-3.5 w-3.5 accent-emerald-500"
                      />
                      {String.fromCharCode(65 + idx)}
                    </label>
                    <Input
                      value={opt}
                      onChange={(e) =>
                        setQForm((f) => ({ ...f, options: f.options.map((o, i2) => (i2 === idx ? e.target.value : o)) }))
                      }
                      placeholder={`${String.fromCharCode(65 + idx)} varianti`}
                      maxLength={200}
                    />
                  </div>
                ))}
              </div>
              <p className="text-[12px] text-mist-500">To‘g‘ri javobni radio tugma bilan belgilang. Bo‘sh variantlar saqlanmaydi (kamida 2 ta to‘ldirilgan bo‘lsin).</p>
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <Button variant="ghost" size="sm" onClick={() => setQForm(EMPTY_Q)} disabled={qSaving}>
                  Tozalash
                </Button>
                <Button size="sm" loading={qSaving} disabled={filledOptions < 2 || qForm.prompt.trim().length < 3} onClick={() => void addQuestion()}>
                  <Icon name="plus" className="h-4 w-4" />
                  Savolni qo‘shish
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </Panel>
  );
}
