import { useCallback, useEffect, useState } from 'react';
import { Avatar, Button, EmptyState, Field, Input, Modal, Spinner, Textarea } from '../ui';
import { Icon } from '../icons';
import { api, errorMessage } from '../../lib/api';
import type { Teacher } from '../../lib/types';
import { ConfirmButton, Notice, Panel, fmt } from './parts';

interface FormState {
  name: string;
  specialty: string;
  experience: string;
  achievements: string;
  color: string;
  bio: string;
}

const EMPTY: FormState = { name: '', specialty: '', experience: '', achievements: '', color: '#38bdf8', bio: '' };

export default function TeachersTab() {
  const [items, setItems] = useState<Teacher[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [editing, setEditing] = useState<Teacher | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.get<{ teachers: Teacher[] }>('/admin/teachers');
      setItems(res.teachers);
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

  const openEdit = (t: Teacher) => {
    setForm({
      name: t.name,
      specialty: t.specialty,
      experience: t.experience ?? '',
      achievements: t.achievements ?? '',
      color: t.color || '#38bdf8',
      bio: t.bio ?? '',
    });
    setFormError(null);
    setEditing(t);
  };

  const save = async () => {
    setFormError(null);
    setSaving(true);
    try {
      if (editing === 'new') {
        await api.post('/admin/teachers', form);
        setNotice({ tone: 'success', text: 'O‘qituvchi qo‘shildi.' });
      } else if (editing) {
        await api.put(`/admin/teachers/${editing.id}`, form);
        setNotice({ tone: 'success', text: 'O‘qituvchi ma’lumotlari yangilandi.' });
      }
      setEditing(null);
      await load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    setNotice(null);
    try {
      await api.del(`/admin/teachers/${id}`);
      setNotice({ tone: 'success', text: 'O‘qituvchi o‘chirildi.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    }
  };

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Panel
      title="O‘qituvchilar"
      desc="Saytdagi «O‘qituvchilar» bo‘limi va kurs kartalarida ko‘rinadigan ustozlar."
      action={
        <Button size="sm" onClick={openNew}>
          <Icon name="plus" className="h-4 w-4" />
          Yangi o‘qituvchi
        </Button>
      }
    >
      <Notice notice={notice} />
      {error && <p className="text-[13px] text-rose-300">{error}</p>}
      {!items && !error && <Spinner label="Yuklanmoqda…" />}
      {items && items.length === 0 && <EmptyState title="O‘qituvchilar yo‘q" text="Birinchi ustozni qo‘shing." />}
      {items && items.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((t) => (
            <li key={t.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="flex items-start gap-3">
                <Avatar name={t.name} color={t.color} />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[15.5px] font-bold text-white">{t.name}</p>
                  <p className="text-[13px] text-indigo-300">{t.specialty}</p>
                  <p className="mt-1 text-[12.5px] text-mist-400">
                    {t.experience || 'Tajriba kiritilmagan'}
                    {t.achievements ? ` · ${t.achievements}` : ''}
                  </p>
                  {t.bio && <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-mist-400">{t.bio}</p>}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-1 border-t border-white/[0.06] pt-3">
                <Button variant="ghost" size="sm" onClick={() => openEdit(t)}>
                  <Icon name="edit" className="h-4 w-4" />
                  Tahrirlash
                </Button>
                <ConfirmButton onConfirm={() => remove(t.id)} text={`«${t.name}» o‘chiriladi. Kurslarga tayinlangan bo‘lsa, ular o‘qituvchisiz qoladi.`} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {items && <p className="mt-4 text-[12px] text-mist-500">Oxirgi yuklash: {fmt(new Date().toISOString())}</p>}

      <Modal open={editing !== null} onClose={() => !saving && setEditing(null)} title={editing === 'new' ? 'Yangi o‘qituvchi' : 'O‘qituvchini tahrirlash'} wide>
        <div className="space-y-4">
          {formError && <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-200">{formError}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ism-familiya" htmlFor="t-name">
              <Input id="t-name" value={form.name} onChange={set('name')} placeholder="Masalan: Nilufar Karimova" maxLength={80} />
            </Field>
            <Field label="Mutaxassislik" htmlFor="t-spec">
              <Input id="t-spec" value={form.specialty} onChange={set('specialty')} placeholder="IELTS, CEFR" maxLength={100} />
            </Field>
            <Field label="Tajriba" htmlFor="t-exp" hint="Masalan: 8 yil tajriba">
              <Input id="t-exp" value={form.experience} onChange={set('experience')} maxLength={60} />
            </Field>
            <Field label="Yutuqlar / sertifikatlar" htmlFor="t-ach">
              <Input id="t-ach" value={form.achievements} onChange={set('achievements')} placeholder="CELTA, IELTS 8.5" maxLength={200} />
            </Field>
          </div>
          <Field label="Ism uchun rang" htmlFor="t-color" hint="Avatar fonida ishlatiladi (#rrggbb)">
            <div className="flex items-center gap-3">
              <input
                id="t-color"
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(form.color) ? form.color : '#38bdf8'}
                onChange={set('color')}
                className="h-10 w-14 cursor-pointer rounded-lg border border-white/10 bg-transparent"
              />
              <Input value={form.color} onChange={set('color')} placeholder="#38bdf8" className="max-w-[140px]" />
            </div>
          </Field>
          <Field label="Biografiya" htmlFor="t-bio">
            <Textarea id="t-bio" value={form.bio} onChange={set('bio')} rows={4} placeholder="Qisqacha tajriba va yondashuv…" maxLength={1000} />
          </Field>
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
