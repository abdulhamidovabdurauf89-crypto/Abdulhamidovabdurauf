import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Alert, Button, Field, Input, Logo } from '../components/ui';
import { Icon } from '../components/icons';
import { useAuth } from '../lib/auth';
import { errorMessage } from '../lib/api';

const nextPath = (role: string) => (role === 'admin' ? '/admin' : '/kabinet');

interface Errors {
  full_name?: string;
  email?: string;
  phone?: string;
  password?: string;
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phoneRe = /^\+?[\d\s().-]{7,20}$/;

export default function AuthPage() {
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') === 'register' ? 'register' : 'login';
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      const target = (location.state as { from?: string } | null)?.from;
      navigate(target && user.role !== 'admin' ? target : nextPath(user.role), { replace: true });
    }
  }, [loading, user, navigate, location.state]);

  const switchMode = (m: 'login' | 'register') => {
    setServerError(null);
    setErrors({});
    setParams(m === 'register' ? { mode: 'register' } : {});
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!emailRe.test(email.trim())) e.email = 'Email manzilni to‘g‘ri kiriting.';
    if (password.length < 8) e.password = 'Parol kamida 8 ta belgidan iborat bo‘lishi kerak.';
    if (mode === 'register') {
      if (fullName.trim().length < 3) e.full_name = 'Ism va familiyani kiriting.';
      if (!phoneRe.test(phone.trim())) e.phone = 'Telefon raqamni to‘g‘ri formatda kiriting.';
    }
    return e;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setServerError(null);
    if (Object.keys(e).length > 0) return;
    setBusy(true);
    try {
      const u =
        mode === 'login'
          ? await login(email.trim(), password)
          : await register({ full_name: fullName.trim(), email: email.trim(), phone: phone.trim(), password });
      const target = (location.state as { from?: string } | null)?.from;
      navigate(target && u.role !== 'admin' ? target : nextPath(u.role), { replace: true });
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-grid opacity-50" />
        <div className="absolute left-1/2 top-[-20%] h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,0.3),transparent)] blur-2xl" />
        <div className="absolute bottom-[-20%] right-[-10%] h-[420px] w-[480px] rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.24),transparent)] blur-2xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md"
      >
        <Link to="/" className="ring-focus mx-auto block w-fit rounded-xl">
          <Logo />
        </Link>

        <div className="card-surface mt-7 rounded-3xl p-6 sm:p-8">
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-ink-900/60 p-1" role="tablist" aria-label="Kirish yoki ro‘yxatdan o‘tish">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={
                  mode === m
                    ? 'rounded-lg bg-gradient-to-r from-brand-500 to-violet-500 px-3 py-2 text-[13px] font-bold text-white'
                    : 'rounded-lg px-3 py-2 text-[13px] font-semibold text-mist-400 hover:text-white'
                }
              >
                {m === 'login' ? 'Kirish' : 'Ro‘yxatdan o‘tish'}
              </button>
            ))}
          </div>

          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
            {mode === 'login' ? 'Shaxsiy kabinetga kirish' : 'O‘quvchi sifatida ro‘yxatdan o‘tish'}
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-mist-400">
            {mode === 'login'
              ? 'Kurslaringiz, test natijalari va uy vazifalaringizni bir joyda kuzatib boring.'
              : 'Ro‘yxatdan o‘tgach, kursga yozilishingiz, test ishlashingiz va davomatni kuzatishingiz mumkin.'}
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <Field label="Ism va familiya" error={errors.full_name} htmlFor="auth-name">
                  <Input
                    id="auth-name"
                    autoComplete="name"
                    placeholder="Ism Familiya"
                    value={fullName}
                    invalid={!!errors.full_name}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </Field>
                <Field label="Telefon raqam" error={errors.phone} htmlFor="auth-phone">
                  <Input
                    id="auth-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+998 90 123 45 67"
                    value={phone}
                    invalid={!!errors.phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </Field>
              </>
            )}

            <Field label="Email" error={errors.email} htmlFor="auth-email">
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                placeholder="siz@misol.uz"
                value={email}
                invalid={!!errors.email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>

            <Field label="Parol" hint="kamida 8 belgi" error={errors.password} htmlFor="auth-password">
              <Input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="••••••••"
                value={password}
                invalid={!!errors.password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>

            {serverError && <Alert tone="error">{serverError}</Alert>}

            <Button type="submit" size="lg" loading={busy} className="w-full">
              {mode === 'login' ? 'Kirish' : 'Ro‘yxatdan o‘tish'}
              {!busy && <Icon name="arrowRight" className="h-4 w-4" />}
            </Button>
          </form>
        </div>

        <p className="mt-5 text-center text-[12.5px] text-mist-500">
          <Link to="/" className="ring-focus rounded text-mist-300 hover:text-white">
            ← Bosh sahifaga qaytish
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
