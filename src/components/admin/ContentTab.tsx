import { useCallback, useEffect, useState } from 'react';
import { Button, Field, Input, Spinner, Textarea } from '../ui';
import { api, errorMessage } from '../../lib/api';
import type { SiteSettings } from '../../lib/types';
import { Notice, Panel } from './parts';

export default function ContentTab({ onChanged }: { onChanged?: () => void }) {
  const [site, setSite] = useState<SiteSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.get<{ site: SiteSettings }>('/admin/settings');
      setSite(res.site);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!site) return;
    setNotice(null);
    setSaving(true);
    try {
      const res = await api.put<{ site: SiteSettings }>('/admin/settings', site);
      setSite(res.site);
      setNotice({ tone: 'success', text: 'Sayt kontenti saqlandi. O‘zgarishlar bosh sahifada aks etadi.' });
      onChanged?.();
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const set = (k: keyof SiteSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setSite((s) => (s ? { ...s, [k]: e.target.value } : s));

  if (error) return <Panel title="Sayt kontenti"><p className="text-[13px] text-rose-300">{error}</p></Panel>;
  if (!site) return <Panel title="Sayt kontenti"><Spinner label="Kontent yuklanmoqda…" /></Panel>;

  return (
    <Panel
      title="Sayt kontenti"
      desc="Bosh sahifadagi matnlar, brend va aloqa ma’lumotlari. O‘zgartirishlar darhol e’lon qilinadi."
      action={
        <Button size="sm" loading={saving} onClick={() => void save()}>
          Saqlash
        </Button>
      }
    >
      <Notice notice={notice} />
      <div className="space-y-5">
        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-mist-500">Brend va hero</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label="Brend nomi" htmlFor="s-brand">
              <Input id="s-brand" value={site.brandName} onChange={set('brandName')} maxLength={40} />
            </Field>
            <Field label="Slogan" htmlFor="s-tag">
              <Input id="s-tag" value={site.tagline} onChange={set('tagline')} maxLength={60} />
            </Field>
            <Field label="Hero belgisi (badge)" htmlFor="s-badge">
              <Input id="s-badge" value={site.heroBadge} onChange={set('heroBadge')} maxLength={60} />
            </Field>
            <Field label="Demo ogohlantirish matni" htmlFor="s-demo">
              <Input id="s-demo" value={site.demoNotice} onChange={set('demoNotice')} maxLength={500} />
            </Field>
          </div>
          <div className="mt-4 grid gap-4">
            <Field label="Hero sarlavha" htmlFor="s-ht" hint="Qatorlarga bo‘lish uchun \n ishlatishingiz mumkin">
              <Textarea id="s-ht" value={site.heroTitle} onChange={set('heroTitle')} rows={2} maxLength={160} />
            </Field>
            <Field label="Hero tavsif" htmlFor="s-hs">
              <Textarea id="s-hs" value={site.heroSubtitle} onChange={set('heroSubtitle')} rows={3} maxLength={600} />
            </Field>
          </div>
        </div>

        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-mist-500">Biz haqimizda</h3>
          <div className="mt-3 space-y-4">
            <Field label="Bo‘lim sarlavhasi" htmlFor="s-at">
              <Input id="s-at" value={site.aboutTitle} onChange={set('aboutTitle')} maxLength={140} />
            </Field>
            <Field label="Matn" htmlFor="s-ax">
              <Textarea id="s-ax" value={site.aboutText} onChange={set('aboutText')} rows={5} maxLength={2000} />
            </Field>
          </div>
        </div>

        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-mist-500">Aloqa</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label="Telefon" htmlFor="s-phone">
              <Input id="s-phone" value={site.phone} onChange={set('phone')} maxLength={40} placeholder="+998 90 000 00 00" />
            </Field>
            <Field label="Email" htmlFor="s-email">
              <Input id="s-email" type="email" value={site.email} onChange={set('email')} maxLength={120} placeholder="info@example.uz" />
            </Field>
            <Field label="Telegram havolasi" htmlFor="s-tg" hint="To‘liq havola: https://t.me/kanal">
              <Input id="s-tg" value={site.telegram} onChange={set('telegram')} maxLength={200} placeholder="https://t.me/…" />
            </Field>
            <Field label="Instagram havolasi" htmlFor="s-ig">
              <Input id="s-ig" value={site.instagram} onChange={set('instagram')} maxLength={200} placeholder="https://instagram.com/…" />
            </Field>
            <Field label="Manzil" htmlFor="s-addr">
              <Input id="s-addr" value={site.address} onChange={set('address')} maxLength={160} />
            </Field>
            <Field label="Ish vaqti" htmlFor="s-hours">
              <Input id="s-hours" value={site.workingHours} onChange={set('workingHours')} maxLength={100} placeholder="Du–Sha: 09:00–18:00" />
            </Field>
          </div>
        </div>

        <div className="flex justify-end">
          <Button loading={saving} onClick={() => void save()}>
            O‘zgarishlarni saqlash
          </Button>
        </div>
      </div>
    </Panel>
  );
}
