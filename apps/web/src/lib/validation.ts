/**
 * Form rules shared by every form on the site. Each check returns a message for
 * the visitor, or undefined when the value is fine. They mirror the API's own
 * validation (the server still has the final say), so people see a clear message
 * next to the field instead of a failed request.
 */

export type Errors<K extends string = string> = Partial<Record<K, string>>;

// Same patterns as the API DTOs.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function hasErrors(errors: Errors): boolean {
  return Object.values(errors).some(Boolean);
}

// ── Text ──────────────────────────────────────────────────────────────────

export function requiredText(
  value: string,
  label: string,
  { min = 1, max }: { min?: number; max?: number } = {},
): string | undefined {
  const v = value.trim();
  if (!v) return `Enter ${label}.`;
  if (v.length < min) return `${capitalise(label)} must be at least ${min} characters.`;
  if (max !== undefined && v.length > max) return `${capitalise(label)} must be ${max} characters or fewer.`;
  return undefined;
}

export function optionalText(value: string, label: string, max: number): string | undefined {
  return value.trim().length > max ? `${capitalise(label)} must be ${max} characters or fewer.` : undefined;
}

export function emailError(value: string, { required = true }: { required?: boolean } = {}): string | undefined {
  const v = value.trim();
  if (!v) return required ? 'Enter your email address.' : undefined;
  if (v.length > 254 || !EMAIL_RE.test(v)) return 'Enter a valid email address, like name@example.com.';
  return undefined;
}

export function phoneError(value: string, { required = true }: { required?: boolean } = {}): string | undefined {
  const v = value.trim();
  if (!v) return required ? 'Enter a phone number.' : undefined;
  if (!PHONE_RE.test(v) || v.replace(/\D/g, '').length < 7) {
    return 'Enter a valid phone number, like +977 9800000000.';
  }
  return undefined;
}

export function passwordError(value: string): string | undefined {
  if (!value) return 'Choose a password.';
  if (value.length < 8) return 'Use at least 8 characters.';
  if (value.length > 128) return 'Use 128 characters or fewer.';
  if (!PASSWORD_RE.test(value)) return 'Include an uppercase letter, a lowercase letter and a number.';
  return undefined;
}

export function confirmPasswordError(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Type the password again.';
  return confirm === password ? undefined : 'The passwords don’t match.';
}

export function urlError(value: string, { required = false }: { required?: boolean } = {}): string | undefined {
  const v = value.trim();
  if (!v) return required ? 'Enter a web address.' : undefined;
  try {
    const url = new URL(v);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error();
    return undefined;
  } catch {
    return 'Enter a full web address starting with https://';
  }
}

// ── Numbers ───────────────────────────────────────────────────────────────

export function numberError(
  value: string | number,
  label: string,
  { required = false, min, max, integer = false }: { required?: boolean; min?: number; max?: number; integer?: boolean } = {},
): string | undefined {
  const raw = String(value).trim();
  if (!raw) return required ? `Enter ${label}.` : undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return `${capitalise(label)} must be a number.`;
  if (integer && !Number.isInteger(n)) return `${capitalise(label)} must be a whole number.`;
  if (min !== undefined && n < min) return `${capitalise(label)} must be at least ${min.toLocaleString('en-IN')}.`;
  if (max !== undefined && n > max) return `${capitalise(label)} must be ${max.toLocaleString('en-IN')} or less.`;
  return undefined;
}

/** For "min – max" pairs; each side should already have passed numberError. */
export function numberRangeError(min: string | number, max: string | number, label = 'maximum'): string | undefined {
  if (String(min).trim() === '' || String(max).trim() === '') return undefined;
  return Number(max) < Number(min) ? `The ${label} can’t be less than the minimum.` : undefined;
}

// ── Dates (yyyy-mm-dd, as used by <input type="date">) ─────────────────────

const pad = (n: number) => String(n).padStart(2, '0');

/** Today in the visitor's own time zone. (toISOString() would give the UTC day.) */
export function todayLocal(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Date-only arithmetic, safe across time zones and daylight saving. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function isValidDate(iso: string): boolean {
  if (!ISO_DATE_RE.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return y >= 1900 && y <= 2100 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function formatDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function dateError(
  value: string,
  label: string,
  { required = false, min, max, minMessage, maxMessage }: { required?: boolean; min?: string; max?: string; minMessage?: string; maxMessage?: string } = {},
): string | undefined {
  if (!value) return required ? `Choose ${label}.` : undefined;
  if (!isValidDate(value)) return `Enter a real date for ${label}.`;
  if (min && value < min) return minMessage ?? `${capitalise(label)} can’t be before ${formatDay(min)}.`;
  if (max && value > max) return maxMessage ?? `${capitalise(label)} can’t be after ${formatDay(max)}.`;
  return undefined;
}

/** The second date must be on (or, with `strict`, after) the first. */
export function dateOrderError(
  start: string,
  end: string,
  { strict = false, message }: { strict?: boolean; message?: string } = {},
): string | undefined {
  if (!start || !end || !isValidDate(start) || !isValidDate(end)) return undefined;
  const bad = strict ? end <= start : end < start;
  return bad ? message ?? (strict ? 'Choose a date after the first one.' : 'Choose a date on or after the first one.') : undefined;
}

function capitalise(s: string) {
  const text = s.replace(/^(a|an|the|your) /i, '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
