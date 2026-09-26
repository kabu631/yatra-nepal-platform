'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { dateError, numberError, optionalText, requiredText, todayLocal } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

/** Largest fixed discount the API accepts: NPR 1,00,000 (in paisa). */
const MAX_FIXED = 10_000_000;
import { useAuth } from '@/lib/auth-context';
import { formatDate, formatPrice } from '@/lib/format';
import { AdminPageHeader, Alert, Badge, Drawer, EmptyState, Field, Icon, LoadingBlock, MoneyInput } from '@/components/admin/ui';
import FieldError from '@/components/ui/field-error';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface PromoCode {
  id: string;
  code: string;
  description: string | null;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  minBookingAmount: number | null;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
}

interface FormState {
  code: string;
  description: string;
  discountType: 'PERCENT' | 'FIXED';
  percent: string;
  fixedAmount: number | undefined; // NPR paisa
  minBookingAmount: number | undefined; // NPR paisa
  maxUses: string;
  isActive: boolean;
  expiresAt: string;
}

const EMPTY: FormState = {
  code: '',
  description: '',
  discountType: 'PERCENT',
  percent: '10',
  fixedAmount: undefined,
  minBookingAmount: undefined,
  maxUses: '',
  isActive: true,
  expiresAt: '',
};

async function call<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (body as { message?: string | string[] }).message;
    throw new Error(Array.isArray(msg) ? msg.join(' · ') : msg ?? 'Request failed');
  }
  return body as T;
}

function status(p: PromoCode): { tone: 'success' | 'neutral' | 'warning' | 'danger'; label: string } {
  if (!p.isActive) return { tone: 'neutral', label: 'Paused' };
  if (p.expiresAt && new Date(p.expiresAt) < new Date()) return { tone: 'danger', label: 'Expired' };
  if (p.maxUses !== null && p.usedCount >= p.maxUses) return { tone: 'warning', label: 'Used up' };
  return { tone: 'success', label: 'Live' };
}

export default function AdminPromosPage() {
  const { token } = useAuth();
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [pageError, setPageError] = useState('');
  const v = useValidation<'code' | 'description' | 'percent' | 'fixed' | 'min' | 'maxUses' | 'expiresAt'>();

  const load = useCallback(() => {
    if (!token) return;
    call<{ data: PromoCode[] }>('/promo/admin?limit=100', token)
      .then((d) => setPromos(d.data ?? []))
      .catch((e: Error) => setPageError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => load(), [load]);

  function openNew() {
    setForm(EMPTY);
    setEditId(null);
    setError('');
    v.setErrors({});
    setOpen(true);
  }

  function openEdit(p: PromoCode) {
    v.setErrors({});
    setForm({
      code: p.code,
      description: p.description ?? '',
      discountType: p.discountType,
      percent: p.discountType === 'PERCENT' ? String(p.discountValue) : '10',
      fixedAmount: p.discountType === 'FIXED' ? p.discountValue : undefined,
      minBookingAmount: p.minBookingAmount ?? undefined,
      maxUses: p.maxUses !== null ? String(p.maxUses) : '',
      isActive: p.isActive,
      expiresAt: p.expiresAt ? p.expiresAt.slice(0, 10) : '',
    });
    setEditId(p.id);
    setError('');
    setOpen(true);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const percent = Number(form.percent);
    const current = editId ? promos.find((p) => p.id === editId) : undefined;
    const code = form.code.trim();
    const expiryChanged = !current || (current.expiresAt?.slice(0, 10) ?? '') !== form.expiresAt;
    const valid = v.check({
      code:
        requiredText(code, 'a code', { min: 3, max: 32 }) ??
        (/^[A-Za-z0-9_-]+$/.test(code) ? undefined : 'Use only letters, numbers, - and _.'),
      description: optionalText(form.description, 'the note', 200),
      percent:
        form.discountType === 'PERCENT'
          ? numberError(form.percent, 'the percentage', { required: true, min: 1, max: 100, integer: true })
          : undefined,
      fixed:
        form.discountType === 'FIXED'
          ? !form.fixedAmount
            ? 'Enter the discount amount in NPR.'
            : form.fixedAmount > MAX_FIXED
              ? 'A fixed discount can be at most NPR 1,00,000.'
              : form.minBookingAmount !== undefined && form.fixedAmount > form.minBookingAmount
                ? 'The discount can’t be more than the minimum spend.'
                : undefined
          : undefined,
      min: form.minBookingAmount !== undefined && form.minBookingAmount > 100_000_000 ? 'That minimum spend is too high.' : undefined,
      maxUses:
        numberError(form.maxUses, 'max uses', { min: 1, max: 1_000_000, integer: true }) ??
        (current && form.maxUses && Number(form.maxUses) < current.usedCount
          ? `This code has already been used ${current.usedCount} times.`
          : undefined),
      expiresAt: expiryChanged
        ? dateError(form.expiresAt, 'the last day', { min: todayLocal(), minMessage: 'Choose today or a later date.' })
        : undefined,
    });
    if (!valid) return;

    // When editing, null clears an optional limit; undefined would leave the old one in place.
    const empty = editId ? null : undefined;
    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim() || empty,
      discountType: form.discountType,
      discountValue: form.discountType === 'PERCENT' ? percent : form.fixedAmount,
      minBookingAmount: form.minBookingAmount ?? empty,
      maxUses: form.maxUses ? parseInt(form.maxUses, 10) : empty,
      isActive: form.isActive,
      // End of the chosen day in Nepal (UTC+5:45) so a code lasts through its last date.
      expiresAt: form.expiresAt ? `${form.expiresAt}T23:59:59+05:45` : empty,
    };

    setSaving(true);
    setError('');
    try {
      await call(editId ? `/promo/admin/${editId}` : '/promo/admin', token, {
        method: editId ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      setOpen(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saving failed.');
    } finally {
      setSaving(false);
    }
  }

  async function toggle(p: PromoCode) {
    if (!token) return;
    try {
      await call(`/promo/admin/${p.id}`, token, { method: 'PATCH', body: JSON.stringify({ isActive: !p.isActive }) });
      setPromos((list) => list.map((x) => (x.id === p.id ? { ...x, isActive: !x.isActive } : x)));
    } catch (e) {
      setPageError(e instanceof Error ? e.message : 'Could not update that code.');
    }
  }

  async function remove(p: PromoCode) {
    if (!token || !confirm(`Delete the code ${p.code}? Past bookings keep their discount.`)) return;
    try {
      await call(`/promo/admin/${p.id}`, token, { method: 'DELETE' });
      setPromos((list) => list.filter((x) => x.id !== p.id));
    } catch (e) {
      setPageError(e instanceof Error ? e.message : 'Could not delete that code.');
    }
  }

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Sales"
        title="Promo codes"
        description="Discounts travellers enter at checkout. Percentage codes work in any currency; fixed-amount codes apply to NPR bookings."
        actions={
          <button type="button" onClick={openNew} className="btn btn-primary btn-sm">
            <Icon name="plus" className="h-4 w-4" strokeWidth={2.4} /> New code
          </button>
        }
      />

      {pageError && (
        <div className="mb-5">
          <Alert>{pageError}</Alert>
        </div>
      )}

      {loading ? (
        <LoadingBlock label="Loading codes" />
      ) : promos.length === 0 ? (
        <div className="border border-sand-200 bg-white shadow-card">
          <EmptyState
            icon={<Icon name="promos" className="h-7 w-7" />}
            title="No promo codes yet"
            body="Create a code for a festival sale, a partner or returning travellers."
            action={
              <button type="button" onClick={openNew} className="btn btn-primary btn-sm">
                Create a code
              </button>
            }
          />
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {promos.map((p) => {
            const st = status(p);
            const usage = p.maxUses ? Math.min(100, (p.usedCount / p.maxUses) * 100) : 0;
            return (
              <li key={p.id} className={`flex flex-col border border-sand-200 bg-white shadow-card ${p.isActive ? '' : 'opacity-70'}`}>
                <div className="flex items-start justify-between gap-3 border-b border-dashed border-sand-300 p-5">
                  <div className="min-w-0">
                    <p className="font-mono text-lg font-extrabold tracking-wider text-navy-800">{p.code}</p>
                    {p.description && <p className="mt-0.5 truncate text-xs text-navy-800/50">{p.description}</p>}
                  </div>
                  <Badge tone={st.tone}>{st.label}</Badge>
                </div>
                <div className="flex-1 space-y-3 p-5">
                  <p className="text-3xl font-extrabold tracking-tight text-brand-500">
                    {p.discountType === 'PERCENT' ? `${p.discountValue}% off` : `${formatPrice(p.discountValue, 'NPR')} off`}
                  </p>
                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="font-bold uppercase tracking-[0.12em] text-navy-800/40">Minimum</dt>
                      <dd className="mt-0.5 font-semibold text-navy-800">{p.minBookingAmount ? formatPrice(p.minBookingAmount, 'NPR') : 'None'}</dd>
                    </div>
                    <div>
                      <dt className="font-bold uppercase tracking-[0.12em] text-navy-800/40">Expires</dt>
                      <dd className="mt-0.5 font-semibold text-navy-800">{p.expiresAt ? formatDate(p.expiresAt) : 'Never'}</dd>
                    </div>
                  </dl>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-navy-800/60">
                      <span>Used</span>
                      <span className="tabular-nums">
                        {p.usedCount}
                        {p.maxUses ? ` of ${p.maxUses}` : ' · unlimited'}
                      </span>
                    </div>
                    {p.maxUses && (
                      <div className="mt-1.5 h-1.5 bg-sand-200">
                        <div className="h-full bg-brand-500" style={{ width: `${usage}%` }} />
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 border-t border-sand-200 p-3">
                  <button type="button" onClick={() => openEdit(p)} className="btn btn-dark btn-sm !px-3 !py-2">
                    Edit
                  </button>
                  <button type="button" onClick={() => toggle(p)} className="btn btn-light btn-sm !px-3 !py-2">
                    {p.isActive ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(p)}
                    className="ml-auto flex h-9 w-9 items-center justify-center text-navy-800/40 hover:bg-red-50 hover:text-red-700"
                    aria-label={`Delete ${p.code}`}
                    title="Delete"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path d="M5 5l10 10M15 5L5 15" />
                    </svg>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={editId ? `Edit ${form.code}` : 'New promo code'}
        width="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn btn-light btn-sm">
              Cancel
            </button>
            <button type="submit" form="promo-form" disabled={saving} className="btn btn-primary btn-sm">
              {saving ? 'Saving…' : editId ? 'Save changes' : 'Create code'}
            </button>
          </div>
        }
      >
        <form id="promo-form" ref={v.formRef} onSubmit={submit} noValidate className="space-y-5">
          {error && <Alert>{error}</Alert>}
          <Field label="Code" htmlFor="pr-code" required error={v.errors.code} hint="Letters, numbers, - and _. Travellers type it at checkout.">
            <input
              id="pr-code"
              required
              minLength={3}
              maxLength={32}
              pattern="[A-Za-z0-9_\-]+"
              value={form.code}
              onChange={(e) => {
                set('code', e.target.value.toUpperCase().replace(/\s/g, ''));
                v.clear('code');
              }}
              placeholder="DASHAIN15"
              className="field font-mono uppercase tracking-wider"
              {...v.invalid('code', 'pr-code')}
            />
          </Field>
          <Field label="Internal note" htmlFor="pr-desc" error={v.errors.description}>
            <input id="pr-desc" maxLength={200} value={form.description} onChange={(e) => { set('description', e.target.value); v.clear('description'); }} placeholder="e.g. Dashain festival campaign" className="field" {...v.invalid('description', 'pr-desc')} />
          </Field>

          <div>
            <p className="field-label">Discount</p>
            <div className="mb-3 grid grid-cols-2 border border-sand-300 bg-white p-0.5">
              {(['PERCENT', 'FIXED'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    set('discountType', t);
                    v.clear('percent', 'fixed');
                  }}
                  className={`py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] ${form.discountType === t ? 'bg-navy-800 text-white' : 'text-navy-800/55'}`}
                >
                  {t === 'PERCENT' ? 'Percentage' : 'Fixed NPR amount'}
                </button>
              ))}
            </div>
            {form.discountType === 'PERCENT' ? (
              <div className="relative">
                <input
                  id="pr-percent"
                  aria-label="Percentage off"
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  value={form.percent}
                  onChange={(e) => {
                    set('percent', e.target.value);
                    v.clear('percent');
                  }}
                  className="field pr-10"
                  {...v.invalid('percent', 'pr-percent')}
                />
                <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-xs font-extrabold text-navy-800/45">%</span>
              </div>
            ) : (
              <MoneyInput
                id="pr-fixed"
                currency="NPR"
                value={form.fixedAmount}
                onChange={(amount) => {
                  set('fixedAmount', amount);
                  v.clear('fixed');
                }}
                placeholder="1000"
                invalid={Boolean(v.errors.fixed)}
              />
            )}
            <FieldError id="pr-percent" message={v.errors.percent} />
            <FieldError id="pr-fixed" message={v.errors.fixed} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Minimum spend" htmlFor="pr-min" hint="NPR bookings only" error={v.errors.min}>
              <MoneyInput
                id="pr-min"
                currency="NPR"
                value={form.minBookingAmount}
                onChange={(amount) => {
                  set('minBookingAmount', amount);
                  v.clear('min', 'fixed');
                }}
                placeholder="None"
                invalid={Boolean(v.errors.min)}
              />
            </Field>
            <Field label="Max uses" htmlFor="pr-max" error={v.errors.maxUses}>
              <input id="pr-max" type="number" min={1} step={1} value={form.maxUses} onChange={(e) => { set('maxUses', e.target.value); v.clear('maxUses'); }} placeholder="Unlimited" className="field" {...v.invalid('maxUses', 'pr-max')} />
            </Field>
          </div>
          <Field label="Last day valid" htmlFor="pr-exp" hint="Leave empty to keep it running." error={v.errors.expiresAt}>
            <input id="pr-exp" type="date" value={form.expiresAt} onChange={(e) => { set('expiresAt', e.target.value); v.clear('expiresAt'); }} className="field" {...v.invalid('expiresAt', 'pr-exp')} />
          </Field>
          <label className="flex cursor-pointer items-center gap-3 border border-sand-200 bg-white px-4 py-3">
            <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} className="h-4 w-4 accent-brand-500" />
            <span className="text-sm font-bold text-navy-800">Live — travellers can use it now</span>
          </label>
        </form>
      </Drawer>
    </div>
  );
}
