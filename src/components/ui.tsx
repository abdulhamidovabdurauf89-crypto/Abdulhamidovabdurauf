import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/* ------------------------------- Logo ------------------------------- */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5 select-none', className)}>
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 via-violet-500 to-violet-600 shadow-[0_8px_24px_-8px_rgba(139,92,246,0.9)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" aria-hidden="true">
          <path d="M12 4.5 20.5 8.6 12 12.7 3.5 8.6 12 4.5Z" fill="currentColor" opacity="0.95" />
          <path
            d="M6.3 11.4v3.3c0 1.9 2.6 3.8 5.7 3.8s5.7-1.9 5.7-3.8v-3.3"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block font-display text-[17px] font-extrabold tracking-tight text-white">
            EDU<span className="text-gradient">VERSE</span>
          </span>
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.22em] text-mist-400">
            Smart Learning Center
          </span>
        </span>
      )}
    </span>
  );
}

/* ------------------------------ Button ------------------------------ */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const buttonBase =
  'ring-focus inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-55 active:translate-y-px';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-brand-500 via-indigo-500 to-violet-500 text-white shadow-[0_10px_34px_-12px_rgba(99,102,241,0.95)] hover:brightness-110 hover:shadow-[0_14px_40px_-12px_rgba(139,92,246,0.95)]',
  secondary: 'border border-indigo-400/25 bg-white/[0.04] text-mist-50 hover:border-indigo-300/50 hover:bg-white/[0.08]',
  ghost: 'text-mist-300 hover:bg-white/[0.06] hover:text-white',
  danger: 'border border-rose-400/30 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-[52px] px-7 text-[15px]',
};

export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button className={cx(buttonBase, variants[variant], sizes[size], className)} disabled={disabled || loading} {...rest}>
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent opacity-80"
        />
      )}
      {children}
    </button>
  );
}

/* ------------------------------- Badge ------------------------------ */
export function Badge({
  children,
  tone = 'brand',
  className,
}: {
  children: ReactNode;
  tone?: 'brand' | 'success' | 'warning' | 'danger' | 'neutral';
  className?: string;
}) {
  const tones: Record<string, string> = {
    brand: 'border-indigo-400/30 bg-indigo-500/10 text-indigo-200',
    success: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200',
    warning: 'border-amber-400/30 bg-amber-500/10 text-amber-200',
    danger: 'border-rose-400/30 bg-rose-500/10 text-rose-200',
    neutral: 'border-white/10 bg-white/[0.05] text-mist-300',
  };
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------- Card ------------------------------- */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('card-surface card-hover rounded-3xl', className)}>{children}</div>;
}

/* --------------------------- Section heading ------------------------ */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  center = true,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  center?: boolean;
  className?: string;
}) {
  return (
    <div className={cx('max-w-2xl', center && 'mx-auto text-center', className)}>
      {eyebrow && (
        <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-500/[0.08] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-200">
          {eyebrow}
        </span>
      )}
      <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl md:text-[42px]">
        {title}
      </h2>
      {subtitle && <p className="mt-4 text-[15px] leading-relaxed text-mist-400">{subtitle}</p>}
    </div>
  );
}

/* ------------------------------ Reveal ------------------------------ */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------- Inputs ----------------------------- */
export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label htmlFor={htmlFor} className={cx('block', className)}>
      <span className="mb-1.5 flex items-center justify-between gap-2 text-[13px] font-semibold text-mist-300">
        {label}
        {hint && <span className="text-[11px] font-normal text-mist-500">{hint}</span>}
      </span>
      {children}
      {error && <span className="mt-1.5 block text-[12px] font-medium text-rose-300">{error}</span>}
    </label>
  );
}

const inputBase =
  'ring-focus w-full rounded-xl border border-white/10 bg-ink-900/70 px-3.5 text-[14px] text-white placeholder:text-mist-500 transition-colors hover:border-white/20 focus:border-violet-400/60 focus:bg-ink-900';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...rest }, ref) {
    return <input ref={ref} className={cx(inputBase, 'h-11', invalid && 'border-rose-400/60', className)} {...rest} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, ...rest }, ref) {
    return (
      <textarea ref={ref} className={cx(inputBase, 'min-h-[112px] py-3 leading-relaxed', invalid && 'border-rose-400/60', className)} {...rest} />
    );
  },
);

export function Select({ className, invalid, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select className={cx(inputBase, 'h-11 appearance-none pr-9 bg-[length:14px] cursor-pointer', invalid && 'border-rose-400/60', className)} {...rest}>
      {children}
    </select>
  );
}

/* ------------------------------- Alert ------------------------------ */
export function Alert({ tone, children, className }: { tone: 'error' | 'success' | 'info'; children: ReactNode; className?: string }) {
  const tones = {
    error: 'border-rose-400/30 bg-rose-500/10 text-rose-100',
    success: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100',
    info: 'border-indigo-400/30 bg-indigo-500/10 text-indigo-100',
  } as const;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('rounded-xl border px-4 py-3 text-[13px] leading-relaxed', tones[tone], className)}>
      {children}
    </div>
  );
}

/* ------------------------------ Spinner ----------------------------- */
export function Spinner({ label = 'Yuklanmoqda…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-mist-400">
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-indigo-400/30 border-t-indigo-300" aria-hidden="true" />
      <span className="text-[13px]">{label}</span>
    </div>
  );
}

/* ------------------------------- Modal ------------------------------ */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-ink-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={cx(
              'card-surface max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border-white/10 p-5 shadow-2xl sm:rounded-3xl sm:p-6',
              wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
            )}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-white">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Yopish"
                className="ring-focus grid h-8 w-8 shrink-0 place-items-center rounded-lg text-mist-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------- Empty state --------------------------- */
export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-10 text-center">
      <p className="text-[15px] font-semibold text-mist-100">{title}</p>
      {text && <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-mist-400">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/* ------------------------------ Avatar ------------------------------ */
export function Avatar({ name, color = '#38bdf8', size = 'md' }: { name: string; color?: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  const dims = { sm: 'h-8 w-8 text-[11px]', md: 'h-11 w-11 text-sm', lg: 'h-16 w-16 text-lg' }[size];
  return (
    <span
      aria-hidden="true"
      className={cx('grid shrink-0 place-items-center rounded-2xl font-display font-bold text-white', dims)}
      style={{
        background: `linear-gradient(140deg, ${color}, rgba(99,102,241,0.85))`,
        boxShadow: `0 10px 30px -14px ${color}`,
      }}
    >
      {initials || '?'}
    </span>
  );
}
