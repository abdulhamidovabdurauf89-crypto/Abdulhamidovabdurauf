import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, EmptyState, Field, Input, Modal, Select, Spinner, Textarea } from '../ui';
import { Icon } from '../icons';
import { api, errorMessage } from '../../lib/api';
import type { Course, Teacher } from '../../lib/types';
import { ConfirmButton, Notice, Panel, Table, Td, Th } from './parts';

interface FormState {
  title: string;
  category: string;
  description: string;
  duration: string;
  price: string;
  schedule: string;
  level: string;
  teacher_id: string;
  is_active: boolean;
}

const EMPTY: FormState = {
  title: '',
  category: 'Ingliz tili',
  description: '',
  duration: '',
  price: 'Narx loyiha talablariga qarab belgilanadi',
  schedule: '',
  level: '',
  teacher_id: '',
  is_active: true,
};

const CATEGORIES = ['Ingliz tili', 'IT', 'Matematika', 'Koreys tili'];

export default function CoursesTab({ onChanged }: { onChanged?: () => void }) {
  const [items, setItems] = useState<Course[] | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [editing, setEditing] = useState<Course | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [c, t] = await Promise.all([
        api.get<{ courses: Course[] }>('/admin/courses'),
        api.get<{ teachers: Teacher[] }>('/admin/teachers'),
      ]);
      setItems(c.courses);
      setTeachers(t.teachers);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openNew = () => {
    setForm(EMPTY);
    setFormError(null);
    setEditing('new');
  };

  const openEdit = (c: Course) => {
    setForm({
      title: c.title,
      category: c.category,
      description: c.description,
      duration: c.duration ?? '',
      price: c.price ?? '',
      schedule: c.schedule ?? '',
      level: c.level ?? '',
      teacher_id: c.teacher ? String(c.teacher.id) : '',
      is_active: !!c.is_active,
    });
    setFormError(null);
    setEditing(c);
  };

  const save = async () => {
    setFormError(null);
    setSaving(true);
    const payload = {
      ...form,
      teacher_id: form.teacher_id ? Number(form.teacher_id) : null,
    };
    try {
      if (editing === 'new') {
        await api.post('/admin/courses', payload);
        setNotice({ tone: 'success', text: 'Kurs qo‘shildi.' });
      } else if (editing) {
        await api.put(`/admin/courses/${editing.id}`, payload);
        setNotice({ tone: 'success', text: 'Kurs yangilandi.' });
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

  const toggleActive = async (c: Course) => {
    setNotice(null);
    try {
      await api.put(`/admin/courses/${c.id}`, {
        title: c.title,
        category: c.category,
        description: c.description,
        duration: c.duration ?? '',
        price: c.price ?? '',
        schedule: c.schedule ?? '',
        level: c.level ?? '',
        teacher_id: c.teacher ? c.teacher.id : null,
        is_active: !c.is_active,
      });
      await load();
      onChanged?.();
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    }
  };

  const remove = async (id: number) => {
    setNotice(null);
    try {
      await api.del(`/admin/courses/${id}`);
      setNotice({ tone: 'success', text: 'Kurs o‘chirildi.' });
      await load();
      onChanged?.();
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    }
  };

  const setInput = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Panel
      title="Kurslar"
      desc="Saytda ko‘rinadigan kurslar, jadval, narx va o‘qituvchi tayinlanishi."
      action={
        <Button size="sm" onClick={openNew}>
          <Icon name="plus" className="h-4 w-4" />
          Yangi kurs
        </Button>
      }
    >
      <Notice notice={notice} />
      {error && <p className="text-[13px] text-rose-300">{error}</p>}
      {!items && !error && <Spinner label="Yuklanmoqda…" />}
      {items && items.length === 0 && <EmptyState title="Kurslar yo‘q" text="Birinchi kursni qo‘shing." />}
      {items && items.length > 0 && (
        <Table
          min={820}
          head={
            <>
              <Th>Kurs</Th>
              <Th>Yo‘nalish</Th>
              <Th>O‘qituvchi</Th>
              <Th>Davomiylik</Th>
              <Th>Holat</Th>
              <Th className="text-right">Amallar</Th>
            </>
          }
        >
          {items.map((c) => (
            <tr key={c.id} className="border-b border-white/[0.05] last:border-0">
              <Td>
                <p className="font-semibold text-mist-100">{c.title}</p>
                <p className="mt-0.5 text-[12px] text-mist-500">{c.schedule || 'Jadval kiritilmagan'}</p>
              </Td>
              <Td>
                <Badge tone="brand">{c.category}</Badge>
              </Td>
              <Td className="text-mist-300">{c.teacher?.name ?? '—'}</Td>
              <Td className="whitespace-nowrap text-mist-300">{c.duration || '—'}</Td>
              <Td>
                <button
                  type="button"
                  onClick={() => void toggleActive(c)}
                  className="ring-focus rounded-lg"
                  title="Holatni almashtirish"
                >
                  <Badge tone={c.is_active ? 'success' : 'neutral'}>{c.is_active ? 'Faol' : 'Nofaol'}</Badge>
                </button>
              </Td>
              <Td className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                    <Icon name="edit" className="h-4 w-4" />
                    <span className="hidden xl:inline">Tahrirlash</span>
                  </Button>
                  <ConfirmButton onConfirm={() => remove(c.id)} text={`«${c.title}» kursi va unga bog‘liq yozilishlar o‘chiriladi.`} />
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={editing !== null} onClose={() => !saving && setEditing(null)} title={editing === 'new' ? 'Yangi kurs' : 'Kursni tahrirlash'} wide>
        <div className="space-y-4">
          {formError && <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-200">{formError}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kurs nomi" htmlFor="c-title">
              <Input id="c-title" value={form.title} onChange={setInput('title')} placeholder="Masalan: IELTS 7+ tayyorlov" maxLength={90} />
            </Field>
            <Field label="Yo‘nalish" htmlFor="c-cat">
              <Select id="c-cat" value={form.category} onChange={setInput('category')}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="O‘qituvchi" htmlFor="c-teacher">
              <Select id="c-teacher" value={form.teacher_id} onChange={setInput('teacher_id')}>
                <option value="">— Tayinlanmagan —</option>
                {teachers.map((t) => (
                  <option key={t.id} value={String(t.id)}>{t.name} ({t.specialty})</option>
                ))}
              </Select>
            </Field>
            <Field label="Davomiyligi" htmlFor="c-dur">
              <Input id="c-dur" value={form.duration} onChange={setInput('duration')} placeholder="6 oy" maxLength={40} />
            </Field>
            <Field label="Dars jadvali" htmlFor="c-sched">
              <Input id="c-sched" value={form.schedule} onChange={setInput('schedule')} placeholder="Du/Ch/Ju · 16:00–18:00" maxLength={100} />
            </Field>
            <Field label="Daraja" htmlFor="c-level">
              <Input id="c-level" value={form.level} onChange={setInput('level')} placeholder="Boshlang‘ich / O‘rta / Yuqori" maxLength={60} />
            </Field>
          </div>
          <Field label="Narx matni" htmlFor="c-price" hint="Aniq raqam emas, tavsif yozing">
            <Input id="c-price" value={form.price} onChange={setInput('price')} maxLength={80} />
          </Field>
          <Field label="Tavsif" htmlFor="c-desc">
            <Textarea id="c-desc" value={form.description} onChange={setInput('description')} rows={4} maxLength={2000} />
          </Field>
          <label className="flex items-center gap-2.5 text-[13.5px] text-mist-200">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="h-4 w-4 rounded border-white/20 bg-ink-800 accent-indigo-500"
            />
            Saytda faol ko‘rinsin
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
    </Panel>
  );
}
