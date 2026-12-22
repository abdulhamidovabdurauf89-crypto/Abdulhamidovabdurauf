import { Avatar, Badge, Card, Reveal, SectionHeading } from '../ui';
import { Icon } from '../icons';
import type { Teacher } from '../../lib/types';

export function TeachersSection({ teachers }: { teachers: Teacher[] }) {
  return (
    <section id="oqituvchilar" className="relative scroll-mt-24 py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="O‘qituvchilar"
          title={
            <>
              Natija — tajribali <span className="text-gradient">ustozlar</span> qo‘lida
            </>
          }
          subtitle="Har bir o‘qituvchi o‘z yo‘nalishida amaliy tajribaga ega va sizning natijangiz uchun mas’ul."
        />

        {teachers.length === 0 ? (
          <p className="mt-12 text-center text-[14px] text-mist-400">O‘qituvchilar ro‘yxati tez orada to‘ldiriladi.</p>
        ) : (
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {teachers.map((t, i) => (
              <Reveal key={t.id} delay={Math.min(i * 0.07, 0.3)}>
                <Card className="group h-full p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute -inset-1 rounded-2xl opacity-50 blur-lg transition-opacity duration-300 group-hover:opacity-75"
                        style={{ background: `radial-gradient(circle, ${t.color}, transparent 70%)` }}
                      />
                      <Avatar name={t.name} color={t.color} size="lg" />
                    </div>
                    <Badge tone="neutral">{t.experience}</Badge>
                  </div>
                  <h3 className="mt-5 font-display text-[17px] font-bold text-white">{t.name}</h3>
                  <p className="mt-1 text-[13px] font-semibold text-indigo-300">{t.specialty}</p>
                  <p className="mt-3 line-clamp-4 text-[13px] leading-relaxed text-mist-400">{t.bio}</p>
                  {t.achievements && (
                    <div className="mt-4 flex items-start gap-2 border-t border-white/[0.07] pt-3.5 text-[12px] leading-relaxed text-mist-300">
                      <Icon name="award" className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <span>{t.achievements}</span>
                    </div>
                  )}
                </Card>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ProcessSection() {
  const steps = [
    { n: '01', title: 'Konsultatsiya', text: 'Maqsadingizni aniqlaymiz, darajangizni baholaymiz va mos kursni tavsiya qilamiz.' },
    { n: '02', title: 'Yozilish', text: 'Sizga qulay guruh va jadvalni tanlaysiz, shartnoma rasmiylashtiriladi.' },
    { n: '03', title: "Ta'lim", text: 'Darslar, uy vazifalari va online testlar kabinetingizda kuzatib boriladi.' },
    { n: '04', title: 'Natija', text: 'Imtihonni topshirasiz, sertifikat olasiz va keyingi bosqichga yo‘naltirilasiz.' },
  ];
  return (
    <section className="relative py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Qanday ishlaymiz"
          title={
            <>
              To‘rtta oddiy <span className="text-gradient">qadam</span>
            </>
          }
          subtitle="Birinchi qo‘ng‘iroqdan natijagacha — har bir bosqich aniq va tushunarli."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={Math.min(i * 0.08, 0.3)}>
              <div className="relative h-full rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6">
                <span className="font-display text-[42px] font-extrabold leading-none text-transparent [-webkit-text-stroke:1px_rgba(129,140,248,0.55)]">
                  {s.n}
                </span>
                <h3 className="mt-4 font-display text-[17px] font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-mist-400">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
