import { useState, type ReactNode } from 'react';
import { Button, Modal, cx } from '../ui';
import { Icon } from '../icons';

export function fmt(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function percentTone(p: number): 'success' | 'warning' | 'danger' {
  if (p >= 75) return 'success';
  if (p >= 50) return 'warning';
  return 'danger';
}

export function Panel({
  title,
  desc,
  action,
  children,
  className,
}: {
  title?: string;
  desc?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx('card-surface rounded-3xl p-5 sm:p-6', className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-display text-[17px] font-bold text-white">{title}</h2>}
            {desc && <p className="mt-1 text-[13px] text-mist-400">{desc}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({ label, value, tone = 'brand' }: { label: string; value: ReactNode; tone?: 'brand' | 'violet' | 'green' | 'amber' }) {
  const tones: Record<string, string> = {
    brand: 'bg-indigo-500/12 text-indigo-300',
    violet: 'bg-violet-500/12 text-violet-300',
    green: 'bg-emerald-500/12 text-emerald-300',
    amber: 'bg-amber-500/12 text-amber-300',
  };
  return (
    <div className="card-surface rounded-2xl p-4">
      <p className="text-[12px] font-medium text-mist-400">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-extrabold text-white">{value}</p>
      <span className={cx('sr-only', tones[tone])}>.</span>
    </div>
  );
}

export function Table({ min = 640, head, children }: { min?: number; head: ReactNode; children: ReactNode }) {
  return (
    <div className="-mx-5 overflow-x-auto sm:mx-0">
      <table className="w-full text-left text-[13.5px]" style={{ minWidth: min }}>
        <thead>
          <tr className="border-b border-white/[0.07] text-[11.5px] uppercase tracking-wider text-mist-500">{head}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cx('px-4 py-3 font-semibold first:pl-0 last:pr-0', className)}>{children}</th>;
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cx('px-4 py-3.5 align-top first:pl-0 last:pr-0', className)}>{children}</td>;
}

export function ConfirmButton({
  onConfirm,
  label = 'O‘chirish',
  title = 'O‘chirishni tasdiqlaysizmi?',
  text = 'Bu amalni ortga qaytarib bo‘lmaydi.',
  busy,
}: {
  onConfirm: () => Promise<void> | void;
  label?: string;
  title?: string;
  text?: string;
  busy?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" className="text-rose-300 hover:bg-rose-500/10" onClick={() => setOpen(true)} aria-label={label}>
        <Icon name="trash" className="h-4 w-4" />
        <span className="hidden xl:inline">{label}</span>
      </Button>
      <Modal open={open} onClose={() => !working && setOpen(false)} title={title}>
        <p className="text-[13.5px] leading-relaxed text-mist-300">{text}</p>
        <div className="mt-5 flex justify-end gap-2.5">
          <Button variant="ghost" size="sm" disabled={working} onClick={() => setOpen(false)}>
            Bekor qilish
          </Button>
          <Button
            variant="danger"
            size="sm"
            loading={working || busy}
            onClick={async () => {
              setWorking(true);
              try {
                await onConfirm();
                setOpen(false);
              } finally {
                setWorking(false);
              }
            }}
          >
            Ha, o‘chirish
          </Button>
        </div>
      </Modal>
    </>
  );
}

export function Notice({ notice }: { notice: { tone: 'success' | 'error'; text: string } | null }) {
  if (!notice) return null;
  return (
    <div
      role="status"
      className={cx(
        'mb-4 rounded-xl border px-4 py-2.5 text-[13px] font-medium',
        notice.tone === 'success' ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200' : 'border-rose-400/25 bg-rose-500/10 text-rose-200',
      )}
    >
      {notice.text}
    </div>
  );
}
