import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge, Button, Card, Reveal, SectionHeading, cx } from '../ui';
import { Icon, categoryIcon } from '../icons';
import type { Course } from '../../lib/types';

function CourseCard({ course, index, onSelect }: { course: Course; index: number; onSelect: (c: Course) => void }) {
  return (
    <Reveal delay={Math.min(index * 0.06, 0.3)}>
      <Card className="group flex h-full flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-indigo-400/25 bg-gradient-to-br from-indigo-500/20 to-violet-500/10 text-indigo-200 transition-transform duration-300 group-hover:scale-105">
            <Icon name={categoryIcon(course.category)} className="h-[22px] w-[22px]" />
          </span>
          <Badge tone="neutral">{course.level}</Badge>
        </div>

        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-300">{course.category}</p>
        <h3 className="mt-1.5 font-display text-[19px] font-bold leading-snug text-white">{course.title}</h3>
        <p className="mt-2.5 line-clamp-3 text-[13.5px] leading-relaxed text-mist-400">{course.description}</p>

        <dl className="mt-5 grid grid-cols-2 gap-2.5 text-[12px]">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
            <dt className="text-mist-500">Davomiylik</dt>
            <dd className="mt-0.5 font-semibold text-mist-100">{course.duration}</dd>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
            <dt className="text-mist-500">Jadval</dt>
            <dd className="mt-0.5 font-semibold text-mist-100">{course.schedule}</dd>
          </div>
        </dl>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            {course.teacher && (
              <p className="truncate text-[12px] text-mist-400">
                Ustoz: <span className="font-semibold text-mist-200">{course.teacher.name}</span>
              </p>
            )}
            <p className="mt-0.5 text-[12px] text-mist-500">Narx: {course.price}</p>
          </div>
          <button
            type="button"
            onClick={() => onSelect(course)}
            className="ring-focus inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold text-indigo-300 transition-colors hover:bg-indigo-500/10 hover:text-indigo-200"
          >
            Batafsil
            <Icon name="arrowRight" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </Card>
    </Reveal>
  );
}

function DetailModal({ course, onClose, onEnroll }: { course: Course | null; onClose: () => void; onEnroll: () => void }) {
  return (
    <AnimatePresence>
      {course && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-end justify-center bg-ink-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={course.title}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="card-surface max-h-[90vh] w-full overflow-y-auto rounded-t-3xl p-6 sm:max-w-xl sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <Badge>{course.category}</Badge>
                <h3 className="mt-3 font-display text-2xl font-extrabold text-white">{course.title}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Yopish"
                className="ring-focus grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 text-mist-300 hover:text-white"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-[14px] leading-relaxed text-mist-300">{course.description}</p>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-[13px]">
              {[
                ['Daraja', course.level],
                ['Davomiylik', course.duration],
                ['Dars jadvali', course.schedule],
                ['Narx', course.price],
                ['O‘qituvchi', course.teacher?.name ?? 'Belgilanadi'],
                ['Tajriba', course.teacher?.experience ?? '—'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3">
                  <dt className="text-[11px] uppercase tracking-wider text-mist-500">{k}</dt>
                  <dd className="mt-1 font-semibold text-mist-100">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Button className="flex-1" onClick={onEnroll}>
                Kursga yozilish
              </Button>
              <Button variant="secondary" className="flex-1" onClick={onClose}>
                Yopish
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CoursesSection({ courses, categories }: { courses: Course[]; categories: string[] }) {
  const [filter, setFilter] = useState('Barchasi');
  const [selected, setSelected] = useState<Course | null>(null);
  const [preselectId, setPreselectId] = useState<number | null>(null);

  const filtered = useMemo(
    () => (filter === 'Barchasi' ? courses : courses.filter((c) => c.category === filter)),
    [courses, filter],
  );

  const enroll = () => {
    if (selected) setPreselectId(selected.id);
    setSelected(null);
    window.dispatchEvent(new CustomEvent('ediverse:enroll', { detail: { courseId: selected?.id } }));
    document.getElementById('boglanish')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="kurslar" className="relative scroll-mt-24 py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Kurslar"
          title={
            <>
              O‘zingizga mos <span className="text-gradient">yo‘nalishni tanlang</span>
            </>
          }
          subtitle="Har bir kurs amaliy loyihalar, nazorat testlari va tajribali ustozlar bilan olib boriladi."
        />

        <div className="mt-9 flex flex-wrap items-center justify-center gap-2">
          {['Barchasi', ...categories].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              className={cx(
                'ring-focus rounded-full border px-4 py-2 text-[13px] font-semibold transition-all',
                filter === c
                  ? 'border-transparent bg-gradient-to-r from-brand-500 to-violet-500 text-white shadow-[0_8px_24px_-10px_rgba(139,92,246,0.9)]'
                  : 'border-white/10 bg-white/[0.03] text-mist-300 hover:border-white/25 hover:text-white',
              )}
              aria-pressed={filter === c}
            >
              {c}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="mt-12 text-center text-[14px] text-mist-400">Bu yo‘nalish bo‘yicha hozircha faol kurs yo‘q.</p>
        ) : (
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c, i) => (
              <CourseCard key={c.id} course={c} index={i} onSelect={setSelected} />
            ))}
          </div>
        )}

        {preselectId !== null && <span className="hidden" aria-hidden="true" />}
      </div>
      <DetailModal course={selected} onClose={() => setSelected(null)} onEnroll={enroll} />
    </section>
  );
}
