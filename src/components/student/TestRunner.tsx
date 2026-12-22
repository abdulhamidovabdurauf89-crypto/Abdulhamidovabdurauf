import { useEffect, useState } from 'react';
import { Alert, Badge, Button, EmptyState, Spinner, cx } from '../ui';
import { Icon } from '../icons';
import { api, errorMessage } from '../../lib/api';
import type { AttemptDetail } from '../../lib/types';

interface Question {
  id: number;
  prompt: string;
  options: string[];
}

interface Payload {
  test: { id: number; title: string; category: string; description: string };
  questions: Question[];
}

interface Result {
  attempt: {
    id: number;
    test_id: number;
    score: number;
    total: number;
    percent: number;
    answered: number;
    created_at: string;
    test_title: string;
  };
  details: AttemptDetail[];
}

export function TestRunner({ testId, onExit, onFinished }: { testId: number; onExit: () => void; onFinished: () => void }) {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let alive = true;
    setPayload(null);
    setLoadError(null);
    setAnswers({});
    setResult(null);
    api
      .get<Payload>(`/tests/${testId}/questions`)
      .then((res) => {
        if (alive) setPayload(res);
      })
      .catch((err) => {
        if (alive) setLoadError(errorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [testId]);

  if (loadError) {
    return (
      <div>
        <Alert tone="error">{loadError}</Alert>
        <Button variant="secondary" className="mt-4" onClick={onExit}>
          Orqaga
        </Button>
      </div>
    );
  }

  if (!payload) return <Spinner label="Savollar yuklanmoqda…" />;

  const { test, questions } = payload;
  if (questions.length === 0) {
    return (
      <div>
        <EmptyState title="Bu testda hali savollar yo‘q" text="Administrator savollarni qo‘shgach, testni ishlash mumkin bo‘ladi." />
        <Button variant="secondary" className="mt-4" onClick={onExit}>
          Orqaga
        </Button>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;

  const submit = async () => {
    if (answeredCount < questions.length) {
      const ok = window.confirm(`Siz ${questions.length} ta savoldan ${answeredCount} tasiga javob berdingiz. Baribir yakunlaysizmi?`);
      if (!ok) return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await api.post<Result>(`/tests/${testId}/submit`, { answers });
      setResult(res);
      onFinished();
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    const { attempt, details } = result;
    const passed = attempt.percent >= 60;
    return (
      <div>
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div
            className={cx(
              'grid h-20 w-20 shrink-0 place-items-center rounded-2xl font-display text-xl font-extrabold',
              passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300',
            )}
          >
            {attempt.percent}%
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-bold text-white">{test.title}</p>
            <p className="mt-0.5 text-[13px] text-mist-400">
              Natija: <span className="font-semibold text-white">{attempt.score}</span> / {attempt.total} to‘g‘ri javob
            </p>
            <div className="mt-2">
              <Badge tone={passed ? 'success' : 'warning'}>{passed ? 'Muvaffaqiyatli topshirildi' : 'Takrorlash tavsiya etiladi'}</Badge>
            </div>
          </div>
        </div>

        <h4 className="mt-6 font-display text-[15px] font-bold text-white">Javoblar tahlili</h4>
        <ol className="mt-3 space-y-3">
          {details.map((d, i) => (
            <li key={d.question_id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="flex items-start gap-3">
                <span
                  className={cx(
                    'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full',
                    d.is_correct ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300',
                  )}
                  aria-label={d.is_correct ? 'To‘g‘ri' : 'Xato'}
                >
                  <Icon name={d.is_correct ? 'check' : 'close'} className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold leading-snug text-mist-100">
                    {i + 1}. {d.prompt}
                  </p>
                  <div className="mt-3 space-y-1.5">
                    {d.options.map((opt, idx) => {
                      const isSelected = d.selected === idx;
                      const isCorrect = d.correct_index === idx;
                      return (
                        <div
                          key={idx}
                          className={cx(
                            'flex items-center gap-2 rounded-lg px-3 py-2 text-[13px]',
                            isCorrect && 'bg-emerald-500/12 text-emerald-200',
                            !isCorrect && isSelected && 'bg-rose-500/12 text-rose-200',
                            !isCorrect && !isSelected && 'text-mist-400',
                          )}
                        >
                          <span className="w-6 shrink-0 text-[11px] font-bold uppercase opacity-70">{String.fromCharCode(65 + idx)}</span>
                          <span className="min-w-0 flex-1">{opt}</span>
                          {isCorrect && <span className="shrink-0 text-[11px] font-semibold">To‘g‘ri javob</span>}
                          {isSelected && !isCorrect && <span className="shrink-0 text-[11px] font-semibold">Sizning javobingiz</span>}
                        </div>
                      );
                    })}
                    {d.selected === null && <p className="text-[12px] text-amber-300/80">Bu savolga javob berilmagan.</p>}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={onExit}>Kabinetga qaytish</Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-indigo-300">{test.category}</p>
          <h4 className="font-display text-lg font-bold text-white">{test.title}</h4>
        </div>
        <Badge tone={answeredCount === questions.length ? 'success' : 'neutral'}>
          {answeredCount} / {questions.length} javob berildi
        </Badge>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden="true">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-400 to-violet-400 transition-all duration-300"
          style={{ width: `${(answeredCount / questions.length) * 100}%` }}
        />
      </div>

      <ol className="mt-5 space-y-4">
        {questions.map((q, i) => (
          <li key={q.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-5">
            <p className="text-[14px] font-semibold leading-snug text-mist-100">
              {i + 1}. {q.prompt}
            </p>
            <div className="mt-3 space-y-2" role="radiogroup" aria-label={`${i + 1}-savol javob variantlari`}>
              {q.options.map((opt, idx) => {
                const selected = answers[q.id] === idx;
                return (
                  <label
                    key={idx}
                    className={cx(
                      'flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[13.5px] transition-colors',
                      selected
                        ? 'border-indigo-400/60 bg-indigo-500/[0.12] text-white'
                        : 'border-white/[0.07] bg-white/[0.02] text-mist-300 hover:border-white/20 hover:bg-white/[0.04]',
                    )}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      name={`q-${q.id}`}
                      checked={selected}
                      onChange={() => setAnswers((a) => ({ ...a, [q.id]: idx }))}
                    />
                    <span
                      className={cx(
                        'grid h-6 w-6 shrink-0 place-items-center rounded-md border text-[11px] font-bold',
                        selected ? 'border-indigo-300/60 bg-indigo-500/25 text-indigo-100' : 'border-white/10 text-mist-400',
                      )}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="min-w-0 flex-1">{opt}</span>
                  </label>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      {submitError && (
        <Alert tone="error" className="mt-5">
          {submitError}
        </Alert>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={submit} loading={submitting}>
          {submitting ? 'Tekshirilmoqda…' : 'Testni yakunlash'}
        </Button>
        <Button variant="ghost" onClick={onExit}>
          Bekor qilish
        </Button>
      </div>
    </div>
  );
}
