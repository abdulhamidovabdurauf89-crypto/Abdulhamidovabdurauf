import { motion } from 'framer-motion';
import { Button } from '../ui';
import { Icon } from '../icons';
import type { SiteSettings } from '../../lib/types';

interface HeroProps {
  site: SiteSettings;
  stats: { courses: number; teachers: number; tests: number; students: number };
}

const ease = [0.22, 1, 0.36, 1] as const;

function FloatCard({
  className,
  delay,
  duration = 7,
  children,
}: {
  className: string;
  delay: number;
  duration?: number;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay, ease }}
      className={className}
    >
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration, delay, repeat: Infinity, ease: 'easeInOut' }}
        className="glass rounded-2xl border border-white/10 p-3.5 shadow-[0_24px_70px_-30px_rgba(79,70,229,0.9)]"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export function Hero({ site, stats }: HeroProps) {
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <section id="bosh" className="relative overflow-hidden pt-[72px]">
      {/* ambient background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-grid opacity-60" />
        <div className="absolute -top-40 left-1/2 h-[620px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(79,70,229,0.28),transparent)] blur-2xl" />
        <div className="absolute right-[-12%] top-[18%] h-[440px] w-[440px] rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.28),transparent)] blur-2xl" />
        <div className="absolute bottom-[-20%] left-[-10%] h-[420px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(56,189,248,0.18),transparent)] blur-2xl" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink-950" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-20">
        {/* copy */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="inline-flex items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-500/[0.08] px-3.5 py-1.5 text-[12px] font-semibold text-indigo-200"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {site.heroBadge}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.08, ease }}
            className="mt-6 font-display text-[40px] font-extrabold leading-[1.08] tracking-tight text-white sm:text-[56px] lg:text-[64px]"
          >
            {site.heroTitle.split(/\n/).map((line, i, arr) => (
              <span key={i} className="block">
                {i === arr.length - 1 ? (
                  <span className="text-gradient">{line}</span>
                ) : (
                  line
                )}
              </span>
            ))}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18, ease }}
            className="mt-6 max-w-xl text-[16px] leading-relaxed text-mist-300 sm:text-[17px]"
          >
            {site.heroSubtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.28, ease }}
            className="mt-8 flex flex-col gap-3 sm:flex-row"
          >
            <Button size="lg" onClick={() => scrollTo('boglanish')}>
              Bepul konsultatsiya
              <Icon name="arrowRight" className="h-4 w-4" />
            </Button>
            <Button size="lg" variant="secondary" onClick={() => scrollTo('kurslar')}>
              <Icon name="play" className="h-4 w-4" />
              Kurslarni ko‘rish
            </Button>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.38, ease }}
            className="mt-10 grid max-w-lg grid-cols-3 gap-3"
          >
            {[
              { label: 'Faol kurslar', value: stats.courses },
              { label: 'Online testlar', value: stats.tests },
              { label: 'O‘qituvchilar', value: stats.teachers },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/[0.08] bg-white/[0.025] px-4 py-3.5">
                <dt className="text-[11px] font-medium uppercase tracking-wider text-mist-500">{s.label}</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold text-white">{s.value}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* visual */}
        <div className="relative mx-auto h-[440px] w-full max-w-[520px] sm:h-[500px]">
          {/* glowing core */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2, ease }}
            className="absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 sm:h-[360px] sm:w-[360px]"
          >
            <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,rgba(56,189,248,0.55),rgba(99,102,241,0.55),rgba(139,92,246,0.6),rgba(56,189,248,0.55))] blur-[42px] opacity-70" />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 26, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-6 rounded-full border border-white/20 bg-ink-900/70 shadow-[inset_0_0_60px_rgba(99,102,241,0.35)] backdrop-blur-xl"
            >
              <div className="absolute inset-8 rounded-full border border-white/10" />
              <div className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-300 shadow-[0_0_18px_4px_rgba(56,189,248,0.9)]" />
              <div className="absolute bottom-0 left-1/2 h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-violet-300 shadow-[0_0_18px_4px_rgba(139,92,246,0.9)]" />
            </motion.div>
            <div className="absolute inset-[34%] grid place-items-center">
              <motion.div
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="grid h-24 w-24 place-items-center rounded-[28px] bg-gradient-to-br from-brand-500 via-indigo-500 to-violet-600 shadow-[0_18px_50px_-12px_rgba(139,92,246,0.95)]"
              >
                <svg viewBox="0 0 24 24" className="h-12 w-12 text-white" fill="none" aria-hidden="true">
                  <path d="M12 4.5 20.5 8.6 12 12.7 3.5 8.6 12 4.5Z" fill="currentColor" />
                  <path d="M6.3 11.4v3.3c0 1.9 2.6 3.8 5.7 3.8s5.7-1.9 5.7-3.8v-3.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </motion.div>
            </div>
          </motion.div>

          {/* floating UI */}
          <FloatCard
            className="absolute left-0 top-6 w-[196px] sm:left-2 sm:top-10"
            delay={0.45}
            duration={6.5}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-mist-400">Bugungi dars</span>
              <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">14:00</span>
            </div>
            <p className="mt-1.5 text-[13px] font-bold text-white">IELTS Speaking</p>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-mist-400">
              <Icon name="users" className="h-3.5 w-3.5 text-indigo-300" />
              12 o‘quvchi · B-204 xona
            </div>
          </FloatCard>

          <FloatCard
            className="absolute right-0 top-16 w-[176px] sm:right-2 sm:top-20"
            delay={0.62}
            duration={8}
          >
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300">
                <Icon name="award" className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-[11px] font-semibold text-mist-400">Test natijasi</p>
                <p className="text-[15px] font-extrabold text-white">
                  92<span className="text-[11px] font-semibold text-emerald-300">%</span>
                </p>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '92%' }}
                transition={{ duration: 1.3, delay: 0.9, ease }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400"
              />
            </div>
          </FloatCard>

          <FloatCard
            className="absolute bottom-16 left-2 w-[210px] sm:bottom-20 sm:left-4"
            delay={0.78}
            duration={7.5}
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-mist-400">Davomat</p>
              <span className="text-[11px] font-bold text-emerald-300">94%</span>
            </div>
            <div className="mt-2.5 flex items-end gap-1.5">
              {[70, 90, 60, 100, 80, 95, 85].map((h, i) => (
                <motion.span
                  key={i}
                  initial={{ height: 4 }}
                  animate={{ height: h * 0.34 }}
                  transition={{ duration: 0.6, delay: 1 + i * 0.07, ease }}
                  className="w-4 rounded-md bg-gradient-to-t from-indigo-500/50 to-sky-400"
                />
              ))}
            </div>
          </FloatCard>

          <FloatCard
            className="absolute bottom-0 right-0 w-[188px] sm:bottom-4 sm:right-4"
            delay={0.95}
            duration={6.8}
          >
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500/20 text-violet-200">
                <Icon name="file" className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-[12px] font-bold text-white">Yangi uy vazifasi</p>
                <p className="text-[11px] text-mist-400">Frontend · 2 kun muddat</p>
              </div>
            </div>
          </FloatCard>
        </div>
      </div>
    </section>
  );
}
