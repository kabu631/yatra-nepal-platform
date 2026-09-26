'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/auth-context';
import { suppliersAdminApi, ApiError, type Supplier, type SupplierInput } from '@/lib/api';
import { AdminPageHeader, Alert, Badge, Drawer, EmptyState, Field, Icon, LoadingBlock } from '@/components/admin/ui';
import { emailError, numberError, optionalText, phoneError, requiredText } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

interface FormState {
  name: string;
  slug: string;
  email: string;
  phone: string;
  description: string;
  commissionPercent: string;
}

const EMPTY: FormState = { name: '', slug: '', email: '', phone: '', description: '', commissionPercent: '15' };

const slugify = (v: string) =>
  v.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

export default function AdminSuppliersPage() {
  const { token } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const v = useValidation<keyof FormState>();

  useEffect(() => {
    if (!token) return;
    suppliersAdminApi
      .list(token)
      .then(setSuppliers)
      .catch((e) => setPageError(e instanceof ApiError ? e.message : 'Could not load suppliers.'))
      .finally(() => setLoading(false));
  }, [token]);

  function openNew() {
    setEditing(null);
    setForm(EMPTY);
    setSlugTouched(false);
    setError('');
    v.setErrors({});
    setOpen(true);
  }

  function openEdit(s: Supplier) {
    setEditing(s);
    setForm({
      name: s.name,
      slug: s.slug,
      email: s.email,
      phone: s.phone ?? '',
      description: s.description ?? '',
      commissionPercent: String(s.commissionPercent),
    });
    setSlugTouched(true);
    setError('');
    v.setErrors({});
    setOpen(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const commission = Number(form.commissionPercent);
    const valid = v.check({
      name: requiredText(form.name, 'the company name', { min: 2, max: 120 }),
      slug:
        optionalText(form.slug, 'the short name', 80) ??
        (form.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug) ? 'Use lowercase letters, numbers and single hyphens.' : undefined),
      email: emailError(form.email),
      phone: phoneError(form.phone, { required: false }),
      commissionPercent: numberError(form.commissionPercent, 'the commission', { required: true, min: 0, max: 100 }),
      description: optionalText(form.description, 'the notes', 2000),
    });
    if (!valid) return;

    // Only send fields the API accepts — never the whole record.
    const payload: SupplierInput = {
      name: form.name.trim(),
      slug: form.slug || undefined,
      email: form.email.trim(),
      phone: form.phone.trim() || undefined,
      description: form.description.trim() || undefined,
      commissionPercent: commission,
    };
    setSaving(true);
    setError('');
    try {
      if (editing) {
        const updated = await suppliersAdminApi.update(editing.id, payload, token);
        setSuppliers((list) => list.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
      } else {
        const created = await suppliersAdminApi.create(payload, token);
        setSuppliers((list) => [...list, { ...created, _count: { products: 0 } }].sort((a, b) => a.name.localeCompare(b.name)));
      }
      setOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Saving failed.');
    } finally {
      setSaving(false);
    }
  }

  async function setActive(s: Supplier, active: boolean) {
    if (!token) return;
    if (!active && !confirm(`Pause ${s.name}? They won’t appear as an option for new listings.`)) return;
    try {
      if (active) await suppliersAdminApi.update(s.id, { isActive: true }, token);
      else await suppliersAdminApi.remove(s.id, token);
      setSuppliers((list) => list.map((x) => (x.id === s.id ? { ...x, isActive: active } : x)));
    } catch (e) {
      setPageError(e instanceof ApiError ? e.message : 'Could not update that supplier.');
    }
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? suppliers.filter((s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)) : suppliers;
  }, [suppliers, search]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="People"
        title="Suppliers"
        description="The operators, hotels and transport companies behind each listing, and the commission we earn from them."
        actions={
          <>
            <label className="relative block w-full sm:w-64">
              <span className="sr-only">Search suppliers</span>
              <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/40" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="field py-2.5 pl-10" />
            </label>
            <button type="button" onClick={openNew} className="btn btn-primary btn-sm">
              <Icon name="plus" className="h-4 w-4" strokeWidth={2.4} /> Add supplier
            </button>
          </>
        }
      />

      {pageError && (
        <div className="mb-5">
          <Alert>{pageError}</Alert>
        </div>
      )}

      {loading ? (
        <LoadingBlock label="Loading suppliers" />
      ) : visible.length === 0 ? (
        <div className="border border-sand-200 bg-white shadow-card">
          <EmptyState icon={<Icon name="suppliers" className="h-7 w-7" />} title={suppliers.length ? 'No match' : 'No suppliers yet'} body="Every listing belongs to a supplier — add one before creating trips." />
        </div>
      ) : (
        <div className="overflow-x-auto border border-sand-200 bg-white shadow-card">
          <table className="w-full min-w-[48rem] text-sm">
            <thead>
              <tr className="border-b border-sand-200 text-left text-[10px] font-extrabold uppercase tracking-[0.14em] text-navy-800/45">
                <th className="px-5 py-3">Supplier</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3 text-center">Listings</th>
                <th className="px-4 py-3 text-center">Commission</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {visible.map((s) => (
                <tr key={s.id} className={`transition-colors hover:bg-sand-50 ${s.isActive ? '' : 'opacity-60'}`}>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-navy-800">{s.name}</p>
                    {s.description && <p className="max-w-xs truncate text-xs text-navy-800/45">{s.description}</p>}
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    <a href={`mailto:${s.email}`} className="block font-semibold text-brand-600 hover:underline">
                      {s.email}
                    </a>
                    {s.phone && <span className="text-navy-800/50">{s.phone}</span>}
                  </td>
                  <td className="px-4 py-3.5 text-center font-bold tabular-nums text-navy-800">{s._count?.products ?? '—'}</td>
                  <td className="px-4 py-3.5 text-center">
                    <span className="inline-block bg-brand-50 px-2 py-1 text-xs font-extrabold tabular-nums text-brand-700">{s.commissionPercent}%</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={s.isActive ? 'success' : 'neutral'}>{s.isActive ? 'Active' : 'Paused'}</Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => openEdit(s)} className="btn btn-dark btn-sm !px-3 !py-2">
                        Edit
                      </button>
                      <button type="button" onClick={() => setActive(s, !s.isActive)} className="btn btn-light btn-sm !px-3 !py-2">
                        {s.isActive ? 'Pause' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? editing.name : 'New supplier'}
        width="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn btn-light btn-sm">
              Cancel
            </button>
            <button type="submit" form="supplier-form" disabled={saving} className="btn btn-primary btn-sm">
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add supplier'}
            </button>
          </div>
        }
      >
        <form id="supplier-form" ref={v.formRef} onSubmit={save} noValidate className="space-y-5">
          {error && <Alert>{error}</Alert>}
          <Field label="Company name" htmlFor="sp-name" required error={v.errors.name}>
            <input
              id="sp-name"
              required
              minLength={2}
              maxLength={120}
              value={form.name}
              onChange={(e) => {
                setForm((f) => ({ ...f, name: e.target.value, slug: slugTouched ? f.slug : slugify(e.target.value) }));
                v.clear('name', 'slug');
              }}
              className="field"
              {...v.invalid('name', 'sp-name')}
            />
          </Field>
          <Field label="Short name" htmlFor="sp-slug" hint="Used internally and in reports." error={v.errors.slug}>
            <input
              id="sp-slug"
              maxLength={80}
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set('slug', slugify(e.target.value));
                v.clear('slug');
              }}
              className="field font-mono text-xs"
              {...v.invalid('slug', 'sp-slug')}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" htmlFor="sp-email" required error={v.errors.email}>
              <input id="sp-email" type="email" required maxLength={254} value={form.email} onChange={(e) => { set('email', e.target.value); v.clear('email'); }} className="field" {...v.invalid('email', 'sp-email')} />
            </Field>
            <Field label="Phone" htmlFor="sp-phone" error={v.errors.phone}>
              <input id="sp-phone" type="tel" maxLength={20} value={form.phone} onChange={(e) => { set('phone', e.target.value); v.clear('phone'); }} placeholder="+977 98…" className="field" {...v.invalid('phone', 'sp-phone')} />
            </Field>
          </div>
          <Field label="Default commission" htmlFor="sp-commission" required error={v.errors.commissionPercent} hint="Listings can override this individually.">
            <div className="relative">
              <input
                id="sp-commission"
                type="number"
                min={0}
                max={100}
                step={0.5}
                required
                value={form.commissionPercent}
                onChange={(e) => {
                  set('commissionPercent', e.target.value);
                  v.clear('commissionPercent');
                }}
                className="field pr-10"
                {...v.invalid('commissionPercent', 'sp-commission')}
              />
              <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-xs font-extrabold text-navy-800/45">%</span>
            </div>
          </Field>
          <Field label="Notes" htmlFor="sp-desc" error={v.errors.description}>
            <textarea id="sp-desc" rows={3} maxLength={2000} value={form.description} onChange={(e) => { set('description', e.target.value); v.clear('description'); }} className="field resize-y" {...v.invalid('description', 'sp-desc')} />
          </Field>
        </form>
      </Drawer>
    </div>
  );
}
