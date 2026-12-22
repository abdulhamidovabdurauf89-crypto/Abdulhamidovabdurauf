import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Field, Input, Reveal, SectionHeading, Select, Textarea } from '../ui';
import { Icon } from '../icons';
import { api, errorMessage } from '../../lib/api';
import type { Course, SiteSettings } from '../../lib/types';

const phoneRe = /^\+?[\d\s().-]{7,20}$/;

interface Errors {
  name?: string;
  phone?: string;
  service_type?: string;
  message?: string;
}

export function ContactSection({ site, categories, courses }: { site: SiteSettings; categories: string[]; courses: Course[] }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const onEnroll = (ev: Event) => {
      const detail = (ev as CustomEvent<{ courseId?: number }>).detail;
      const course = courses.find((c) => c.id === detail?.courseId);
      if (!course) return;
      if (categories.includes(course.category)) setServiceType(course.category);
      setMessage(`Menga «${course.title}» kursi bo‘yicha ma’lumot kerak.`);
      setResult(null);
    };
    window.addEventListener('ediverse:enroll', onEnroll as EventListener);
    return () => window.removeEventListener('ediverse:enroll', onEnroll as EventListener);
  }, [courses, categories]);

  const validate = (): Errors => {
    const e: Errors = {};
    if (name.trim().length < 2) e.name = 'Ismingizni kiriting (kamida 2 belgi).';
    if (!phoneRe.test(phone.trim())) e.phone = 'Telefon raqamni to‘g‘ri formatda kiriting, masalan: +998 90 123 45 67.';
    if (!serviceType) e.service_type = 'Xizmat (kurs) turini tanlang.';
    if (message.trim().length < 10) e.message = 'Loyiha yoki maqsadingiz haqida qisqacha yozing (kamida 10 belgi).';
    return e;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setResult(null);
    if (Object.keys(e).length > 0) return;
    setSending(true);
    try {
      const res = await api.post<{ ok: boolean; message: string }>('/inquiries', {
        name: name.trim(),
        phone: phone.trim(),
        service_type: serviceType,
        message: message.trim(),
      });
      setResult({ tone: 'success', text: res.message });
      setName('');
      setPhone('');
      setServiceType('');
      setMessage('');
    } catch (err) {
      setResult({ tone: 'error', text: errorMessage(err) });
    } finally {
      setSending(false);
    }
  };

  const phoneHref = `tel:${site.phone.replace(/\s+/g, '')}`;

  return (
    <section id="boglanish" className="relative scroll-mt-24 py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute bottom-0 left-1/2 h-[480px] w-[860px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.16),transparent)] blur-2xl" />
      </div>
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Bog‘lanish"
          title={
            <>
              Birinchi qadamni <span className="text-gradient">bugun tashlang</span>
            </>
          }
          subtitle="Arizani qoldiring — administrator siz bilan tez orada bog‘lanadi. Yoki to‘g‘ridan-to‘g‘ri Telegram yoki Instagram orqali yozishingiz mumkin."
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Reveal>
            <form onSubmit={onSubmit} noValidate className="card-surface rounded-3xl p-6 sm:p-8">
              <h3 className="font-display text-lg font-bold text-white">Ariza qoldirish</h3>
              <p className="mt-1 text-[13px] text-mist-400">Barcha maydonlar to‘ldirilishi shart.</p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Field label="Ism" error={errors.name} htmlFor="contact-name">
                  <Input
                    id="contact-name"
                    name="name"
                    autoComplete="name"
                    placeholder="Ism Familiya"
                    value={name}
                    invalid={!!errors.name}
                    aria-invalid={!!errors.name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
                <Field label="Telefon raqam" error={errors.phone} htmlFor="contact-phone">
                  <Input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+998 90 123 45 67"
                    value={phone}
                    invalid={!!errors.phone}
                    aria-invalid={!!errors.phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </Field>
              </div>

              <Field label="Xizmat turi" error={errors.service_type} htmlFor="contact-service" className="mt-4">
                <Select
                  id="contact-service"
                  name="service_type"
                  value={serviceType}
                  invalid={!!errors.service_type}
                  aria-invalid={!!errors.service_type}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="">Tanlang…</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="Boshqa">Boshqa savol / taklif</option>
                </Select>
              </Field>

              <Field label="Loyiha haqida qisqacha ma’lumot" error={errors.message} htmlFor="contact-message" className="mt-4">
                <Textarea
                  id="contact-message"
                  name="message"
                  placeholder="Maqsadingiz, hozirgi darajangiz va qulay vaqtingiz haqida qisqacha yozing…"
                  value={message}
                  invalid={!!errors.message}
                  aria-invalid={!!errors.message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </Field>

              {result && (
                <Alert tone={result.tone} className="mt-5">
                  {result.text}
                </Alert>
              )}

              <Button type="submit" size="lg" loading={sending} className="mt-6 w-full sm:w-auto">
                {sending ? 'Yuborilmoqda…' : 'Arizani yuborish'}
                {!sending && <Icon name="arrowRight" className="h-4 w-4" />}
              </Button>
            </form>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="flex h-full flex-col gap-4">
              <div className="card-surface rounded-3xl p-6">
                <h3 className="font-display text-lg font-bold text-white">Tezkor aloqa</h3>
                <div className="mt-5 space-y-3">
                  <a
                    href={site.telegram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ring-focus group flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 transition-all hover:border-sky-400/40 hover:bg-sky-500/[0.08]"
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky-500/15 text-sky-300">
                      <Icon name="telegram" className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-[14px] font-bold text-white">Telegram</span>
                      <span className="block text-[12px] text-mist-400">Kanallar orqali yozish</span>
                    </span>
                    <Icon name="arrowRight" className="ml-auto h-4 w-4 text-mist-500 transition-transform group-hover:translate-x-0.5" />
                  </a>
                  <a
                    href={site.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ring-focus group flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 transition-all hover:border-pink-400/40 hover:bg-pink-500/[0.08]"
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-pink-500/15 text-pink-300">
                      <Icon name="instagram" className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-[14px] font-bold text-white">Instagram</span>
                      <span className="block text-[12px] text-mist-400">@dasturchi_26</span>
                    </span>
                    <Icon name="arrowRight" className="ml-auto h-4 w-4 text-mist-500 transition-transform group-hover:translate-x-0.5" />
                  </a>
                  <a
                    href={phoneHref}
                    className="ring-focus group flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 transition-all hover:border-indigo-400/40 hover:bg-indigo-500/[0.08]"
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-500/15 text-indigo-300">
                      <Icon name="phone" className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-[14px] font-bold text-white">{site.phone}</span>
                      <span className="block text-[12px] text-mist-400">Ish vaqti: {site.workingHours}</span>
                    </span>
                  </a>
                </div>
              </div>

              <div className="card-surface flex-1 rounded-3xl p-6">
                <h3 className="font-display text-lg font-bold text-white">Manzil</h3>
                <p className="mt-3 flex items-start gap-2.5 text-[13.5px] leading-relaxed text-mist-300">
                  <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
                  {site.address}
                </p>
                <p className="mt-2 flex items-start gap-2.5 text-[13.5px] leading-relaxed text-mist-300">
                  <Icon name="mail" className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
                  {site.email}
                </p>
                <div className="mt-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[12px] leading-relaxed text-mist-400">
                  Arizalar administrator panelida qayd etiladi va sizning iltimosingiz bo‘yicha alohida ko‘rib chiqiladi.
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
