import { Card, Reveal, SectionHeading } from '../ui';
import { Icon } from '../icons';
import type { SiteSettings } from '../../lib/types';

const FEATURES = [
  {
    icon: 'user',
    title: 'Har bir o‘quvchiga individual yondashuv',
    text: 'Guruhlar kichik — har bir o‘quvchining darajasi, maqsadi va sur’ati alohida kuzatiladi.',
  },
  {
    icon: 'target',
    title: 'Amaliyoyatga asoslangan dastur',
    text: 'Nazariya emas, real loyihalar va imtihon formatidagi mashqlar orqali mustahkam ko‘nikma.',
  },
  {
    icon: 'chart',
    title: 'Doimiy nazorat va tahlil',
    text: 'Online testlar, uy vazifalari va davomat o‘quvchi kabinetida shaffof ko‘rinadi.',
  },
  {
    icon: 'users',
    title: 'Tajribali ustozlar',
    text: 'Soha mutaxassislari sertifikat va xalqaro imtihon tajribasiga ega o‘qituvchilar.',
  },
  {
    icon: 'shield',
    title: 'Qulay va xavfsiz platforma',
    text: 'Shaxsiy kabinet, jadval va natijalar bir joyda — ma’lumotlaringiz himoyalangan.',
  },
  {
    icon: 'chat',
    title: 'Qo‘llab-quvvatlash',
    text: 'Kurs davomida va tugagandan so‘ng ham savollaringiz javobsiz qolmaydi.',
  },
];

export function AboutSection({ site }: { site: SiteSettings }) {
  return (
    <section id="biz-haqimizda" className="relative scroll-mt-24 py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,0.14),transparent)] blur-2xl" />
      </div>
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Biz haqimizda"
          title={
            <>
              Nega aynan <span className="text-gradient">EDUVERSE</span>?
            </>
          }
          subtitle={site.aboutText}
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={Math.min(i * 0.06, 0.3)}>
              <Card className="h-full p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-indigo-400/25 bg-indigo-500/[0.12] text-indigo-200">
                  <Icon name={f.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-[16px] font-bold leading-snug text-white">{f.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-mist-400">{f.text}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export { FEATURES };
