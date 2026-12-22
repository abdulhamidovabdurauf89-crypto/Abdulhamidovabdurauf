import { Badge, Button, Card, Reveal, SectionHeading } from '../ui';
import { Icon, categoryIcon } from '../icons';
import type { TestSummary } from '../../lib/types';

export function TestsSection({ tests }: { tests: TestSummary[] }) {
  return (
    <section id="testlar" className="relative scroll-mt-24 py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute right-[10%] top-[10%] h-[380px] w-[380px] rounded-full bg-[radial-gradient(closest-side,rgba(56,189,248,0.14),transparent)] blur-2xl" />
      </div>
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Online testlar"
          title={
            <>
              Darajangizni <span className="text-gradient">bepul sinab ko‘ring</span>
            </>
          }
          subtitle="Ro‘yxatdan o‘ting, testni ishlang va natijangiz avtomatik hisoblanadi. Xatolar tahlili va natijalar tarixi shaxsiy kabinetingizda saqlanadi."
        />

        {tests.length === 0 ? (
          <p className="mt-12 text-center text-[14px] text-mist-400">Testlar tez orada qo‘shiladi.</p>
        ) : (
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {tests.map((t, i) => (
              <Reveal key={t.id} delay={Math.min(i * 0.06, 0.3)}>
                <Card className="group flex h-full flex-col p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl border border-sky-400/25 bg-sky-500/[0.12] text-sky-200">
                      <Icon name={categoryIcon(t.category)} className="h-5 w-5" />
                    </span>
                    <Badge tone="neutral">{t.question_count} savol</Badge>
                  </div>
                  <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300">{t.category}</p>
                  <h3 className="mt-1.5 font-display text-[17px] font-bold text-white">{t.title}</h3>
                  <p className="mt-2 flex-1 text-[13px] leading-relaxed text-mist-400">{t.description}</p>
                  <a
                    href="/kirish"
                    className="ring-focus mt-5 inline-flex items-center gap-1.5 self-start rounded-lg text-[13px] font-semibold text-indigo-300 transition-colors hover:text-indigo-200"
                  >
                    Testni boshlash
                    <Icon name="arrowRight" className="h-3.5 w-3.5" />
                  </a>
                </Card>
              </Reveal>
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-col items-center gap-4 rounded-3xl border border-indigo-400/20 bg-gradient-to-r from-indigo-500/[0.12] via-violet-500/[0.08] to-sky-500/[0.1] p-7 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <h3 className="font-display text-lg font-bold text-white">Testlar o‘quvchi kabinetida</h3>
            <p className="mt-1 max-w-xl text-[13.5px] text-mist-300">
              Ro‘yxatdan o‘tgach, o‘zingizga tegishli kursga yoziling va barcha test natijalaringizni bir joyda saqlang.
            </p>
          </div>
          <a href="/kirish?mode=register">
            <Button>
              Royxatdan o‘tish
              <Icon name="arrowRight" className="h-4 w-4" />
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}

export function ContactPlaceholder() {
  return null;
}
