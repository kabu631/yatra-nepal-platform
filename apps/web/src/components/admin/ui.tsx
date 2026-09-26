'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import FieldError from '../ui/field-error';

/* ─────────────────────────────────────────────────────────────────────────────
   Small building blocks shared by every admin screen, so the back office
   uses the same type, colour and spacing as the public site.
   ───────────────────────────────────────────────────────────────────────────── */

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 border-b border-sand-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-2 text-2xl font-extrabold leading-tight text-navy-800 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-navy-800/55">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className = '',
  bodyClassName = 'p-5 sm:p-6',
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`border border-sand-200 bg-white shadow-card ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-4 border-b border-sand-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-extrabold text-navy-800">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-navy-800/50">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

const STAT_TONES = {
  light: 'bg-white text-navy-800 border-sand-200',
  brand: 'bg-brand-500 text-white border-brand-500 shadow-glow',
  navy: 'bg-navy-800 text-white border-navy-800',
} as const;

export function StatCard({
  label,
  value,
  hint,
  href,
  tone = 'light',
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
  tone?: keyof typeof STAT_TONES;
  icon?: ReactNode;
}) {
  const muted = tone === 'light' ? 'text-navy-800/50' : 'text-white/70';
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={`text-[10px] font-extrabold uppercase tracking-[0.18em] ${muted}`}>{label}</p>
        {icon && <span className={tone === 'light' ? 'text-brand-500' : 'text-white/80'}>{icon}</span>}
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">{value}</p>
      {hint && <p className={`mt-1 text-xs font-medium ${muted}`}>{hint}</p>}
    </>
  );
  const cls = `block border p-5 transition-[transform,box-shadow] duration-300 ${STAT_TONES[tone]} ${tone === 'light' ? 'shadow-card' : ''}`;
  return href ? (
    <Link href={href} className={`${cls} hover:-translate-y-0.5 hover:shadow-lift`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

const BADGE_TONES = {
  neutral: 'bg-sand-100 text-navy-800/70 border-sand-300',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-navy-50 text-navy-700 border-navy-200',
  brand: 'bg-brand-50 text-brand-700 border-brand-200',
} as const;

export type BadgeTone = keyof typeof BADGE_TONES;

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] ${BADGE_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Booking status → badge colour, shared by the dashboard and bookings list. */
export const BOOKING_TONE: Record<string, BadgeTone> = {
  PENDING: 'warning',
  HELD: 'brand',
  CONFIRMED: 'success',
  COMPLETED: 'info',
  CANCELLED: 'neutral',
  EXPIRED: 'neutral',
};

export function Spinner({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-[3px] border-brand-500/25 border-t-brand-500 ${className}`}
    />
  );
}

export function LoadingBlock({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-xs font-bold uppercase tracking-[0.16em] text-navy-800/40">
      <Spinner />
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center bg-sand-100 text-navy-800/35">
        {icon ?? (
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        )}
      </span>
      <p className="mt-4 text-base font-extrabold text-navy-800">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-navy-800/55">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Alert({ tone = 'danger', children }: { tone?: 'danger' | 'success' | 'info'; children: ReactNode }) {
  const styles = {
    danger: 'border-red-200 bg-red-50 text-red-800',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    info: 'border-navy-200 bg-navy-50 text-navy-800',
  }[tone];
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`border px-4 py-3 text-sm font-semibold ${styles}`}>
      {children}
    </div>
  );
}

/** Labelled form row. `error` shows a validation message tied to the `htmlFor` input. */
export function Field({
  label,
  hint,
  htmlFor,
  required,
  error,
  children,
  className = '',
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {required && <span className="ml-0.5 text-brand-500">*</span>}
      </label>
      {children}
      {htmlFor && <FieldError id={htmlFor} message={error} />}
      {hint && <p className="mt-1.5 text-xs text-navy-800/50">{hint}</p>}
    </div>
  );
}

/**
 * Money input in whole currency units (rupees / dollars) while the value is
 * kept in the smallest unit (paisa / cents), as the API stores it.
 */
export function MoneyInput({
  id,
  value,
  onChange,
  currency,
  placeholder,
  required,
  invalid,
}: {
  id?: string;
  value: number | undefined;
  onChange: (smallest: number | undefined) => void;
  currency: 'NPR' | 'USD';
  placeholder?: string;
  required?: boolean;
  /** Marks the input invalid; the message is shown by the surrounding Field. */
  invalid?: boolean;
}) {
  const display = value === undefined ? '' : String(value / 100);
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-xs font-extrabold text-navy-800/45">
        {currency === 'NPR' ? 'NPR' : 'US$'}
      </span>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step={currency === 'NPR' ? 1 : 0.01}
        required={required}
        value={display}
        placeholder={placeholder}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === '') return onChange(undefined);
          const n = Number(raw);
          if (Number.isFinite(n) && n >= 0) onChange(Math.round(n * 100));
        }}
        className="field pl-14 tabular-nums"
        aria-invalid={invalid || undefined}
        aria-describedby={invalid && id ? `${id}-error` : undefined}
      />
    </div>
  );
}

/**
 * Right-hand sheet for create/edit forms. Locks page scroll, closes on Escape,
 * and keeps focus inside while open.
 */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  footer,
  children,
  width = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  width?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <button
        type="button"
        aria-label="Close panel"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-navy-950/45 backdrop-blur-[2px] animate-fade-in"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={`relative flex h-full w-full ${width} flex-col bg-sand-50 shadow-lift outline-none animate-[drawer-in_0.45s_var(--ease-out-expo)_both]`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-sand-200 bg-white px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-extrabold text-navy-800">{title}</h2>
            {subtitle && <p className="mt-0.5 truncate text-xs text-navy-800/50">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center text-navy-800/50 transition-colors hover:bg-sand-100 hover:text-navy-800"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">{children}</div>
        {footer && <div className="border-t border-sand-200 bg-white px-5 py-4 sm:px-7">{footer}</div>}
      </div>
    </div>
  );
}

/** Section inside a drawer form: numbered title + content. */
export function FormSection({ step, title, description, children }: { step?: number; title: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="border border-sand-200 bg-white p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-5 flex items-start gap-3">
        {step !== undefined && (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-navy-800 text-xs font-extrabold text-white">{step}</span>
        )}
        <div>
          <h3 className="text-sm font-extrabold text-navy-800">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-navy-800/50">{description}</p>}
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

/** Icon paths used across the admin (24×24, stroke). */
export const ICONS = {
  dashboard: 'M4 5a1 1 0 011-1h5v7H4V5zm10-1h5a1 1 0 011 1v4h-6V4zM4 15h6v5H5a1 1 0 01-1-1v-4zm10-2h6v6a1 1 0 01-1 1h-5v-7z',
  analytics: 'M4 20V10m6 10V4m6 16v-7m4 7H3',
  bookings: 'M8 7V3m8 4V3M4 11h16M5 21h14a1 1 0 001-1V6a1 1 0 00-1-1H5a1 1 0 00-1 1v14a1 1 0 001 1z',
  promos: 'M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z',
  tours: 'M3 20l6-11 4 6 3-4 5 9H3zM14 6a2 2 0 104 0 2 2 0 00-4 0',
  flights: 'M10.5 13.5L3 11l1.5-1.5 7.5.5 4-4.5a2.1 2.1 0 013 3l-4.5 4 .5 7.5L13.5 21 11 13.5',
  hotels: 'M3 21V8l9-5 9 5v13M9 21v-6h6v6M3 21h18',
  buses: 'M6 17h12M6 17a2 2 0 01-2-2V6a2 2 0 012-2h12a2 2 0 012 2v9a2 2 0 01-2 2M6 17v2m12-2v2M4 11h16M8 14h.01M16 14h.01',
  products: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
  hero: 'M4 16l4.6-4.6a2 2 0 012.8 0L16 16m-2-2l1.6-1.6a2 2 0 012.8 0L20 14M14 8h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z',
  blog: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.4-9.4a2 2 0 112.8 2.8L11.8 15H9v-2.8l8.6-8.6z',
  pages: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.6a1 1 0 01.7.3l5.4 5.4a1 1 0 01.3.7V19a2 2 0 01-2 2z',
  messages: 'M3 8l7.9 5.3a2 2 0 002.2 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  reviews: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7L12 3z',
  suppliers: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1m-1 4h1m4-4h1m-1 4h1m-6 8v-4h4v4',
  users: 'M16 20v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1m20 0v-1a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8M13 7a4 4 0 11-8 0 4 4 0 018 0z',
  external: 'M14 4h6v6m0-6L10 14M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5',
  plus: 'M12 5v14M5 12h14',
  search: 'M21 21l-4.3-4.3M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z',
  calendar: 'M8 7V3m8 4V3M4 11h16M5 21h14a1 1 0 001-1V6a1 1 0 00-1-1H5a1 1 0 00-1 1v14a1 1 0 001 1z',
  route: 'M6 19a2 2 0 100-4 2 2 0 000 4zm12-10a2 2 0 100-4 2 2 0 000 4zM6 15V9a4 4 0 014-4h2m6 4v6a4 4 0 01-4 4h-2',
  edit: 'M15.2 5.2l3.6 3.6M4 20l1-4.4L16.2 4.4a2.5 2.5 0 013.6 3.6L8.4 19 4 20z',
  eyeOff: 'M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.1A9.8 9.8 0 0112 5c5 0 9 4.5 10 7-.4 1-1.2 2.3-2.4 3.5M6.6 6.6C4.4 8 2.8 10.2 2 12c1 2.5 5 7 10 7 1.8 0 3.4-.6 4.8-1.4',
  eye: 'M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12zm10 3a3 3 0 100-6 3 3 0 000 6z',
  logout: 'M15 17l5-5-5-5m5 5H9m4 9H5a1 1 0 01-1-1V4a1 1 0 011-1h8',
  menu: 'M4 6h16M4 12h16M4 18h16',
  collapse: 'M11 17l-5-5 5-5m7 10l-5-5 5-5',
  money: 'M12 3v18M16.5 7.5c-.8-1.2-2.4-2-4.5-2-2.8 0-4.5 1.4-4.5 3.2 0 4.3 9 2.2 9 6.6 0 1.8-1.8 3.2-4.5 3.2-2.3 0-4-.9-4.8-2.3',
  percent: 'M19 5L5 19M7.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm9 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
} as const;

export function Icon({ name, className = 'h-5 w-5', strokeWidth = 1.8 }: { name: keyof typeof ICONS; className?: string; strokeWidth?: number }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}
