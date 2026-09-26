'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import {
  adminApi, suppliersAdminApi, ApiError,
  type AdminProductRow, type CreateProductPayload, type Supplier,
} from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { categoryInfo } from '@/lib/categories';
import ImageManager from './image-manager';
import { numberError, optionalText, requiredText, type Errors } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

/** Highest price accepted for one listing: 1 crore (NPR) / 1 million (USD), in the smallest unit. */
const MAX_PRICE = 1_000_000_000;
import {
  AdminPageHeader, Alert, Badge, Drawer, EmptyState, Field, FormSection, Icon, LoadingBlock, MoneyInput,
} from './ui';

// ── Per-service configuration ─────────────────────────────────────────────────

export interface ServiceConfig {
  eyebrow: string;
  title: string;
  description: string;
  /** Singular noun for buttons: "trip", "flight", "hotel"… */
  noun: string;
  categories: { value: string; label: string }[];
  defaultCategory: string;
  durationLabel: string;
  durationUnit: string;
  priceLabel: string;
  groupSizeLabel: string;
  highlightsLabel: string;
  highlightsPlaceholder: string;
  quickHighlights?: string[];
  /** Show the per-day permit fee field (treks and expeditions). */
  permitFee?: boolean;
  extraAction?: { label: string; hrefBase: string };
}

// ── Form state ────────────────────────────────────────────────────────────────

interface FormState {
  supplierId: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  location: string;
  durationDays: number;
  maxGroupSize: number;
  priceAmount: number | undefined;
  priceCurrency: string;
  foreignPriceAmount: number | undefined;
  permitFeePerDayAmount: number | undefined;
  commissionPercent: number | undefined;
  images: string[];
  highlights: string;
}

function emptyForm(config: ServiceConfig, supplierId: string): FormState {
  return {
    supplierId,
    title: '',
    slug: '',
    category: config.defaultCategory,
    description: '',
    location: '',
    durationDays: 1,
    maxGroupSize: 12,
    priceAmount: undefined,
    priceCurrency: 'NPR',
    foreignPriceAmount: undefined,
    permitFeePerDayAmount: undefined,
    commissionPercent: undefined,
    images: [],
    highlights: '',
  };
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

const lines = (text: string) => text.split('\n').map((s) => s.trim()).filter(Boolean);

type StatusFilter = 'live' | 'hidden' | 'all';

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ServiceProductsPage({ config }: { config: ServiceConfig }) {
  const { token } = useAuth();
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [status, setStatus] = useState<StatusFilter>('live');
  const [flash, setFlash] = useState('');

  // Editor
  const [mode, setMode] = useState<'closed' | 'new' | 'edit'>('closed');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm(config, ''));
  const [initial, setInitial] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');
  const v = useValidation<keyof FormState>();
  const [opening, setOpening] = useState<string | null>(null);
  const originalSlug = useRef('');

  const categoryValues = useMemo(() => config.categories.map((c) => c.value), [config.categories]);

  const load = useCallback(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([adminApi.getProducts(token), suppliersAdminApi.list(token)])
      .then(([rows, sups]) => {
        setProducts(rows.filter((p) => categoryValues.includes(p.category)));
        setSuppliers(sups);
        setLoadErr('');
      })
      .catch((e) => setLoadErr(e instanceof ApiError ? e.message : 'Could not load listings.'))
      .finally(() => setLoading(false));
  }, [token, categoryValues]);

  useEffect(() => load(), [load]);

  // "?new=1" (from dashboard shortcuts) opens a blank editor once data is in.
  const autoOpened = useRef(false);
  useEffect(() => {
    if (autoOpened.current || loading || typeof window === 'undefined') return;
    if (new URLSearchParams(window.location.search).get('new') === '1') {
      autoOpened.current = true;
      openNew();
      window.history.replaceState(null, '', window.location.pathname);
    }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(''), 4000);
    return () => clearTimeout(id);
  }, [flash]);

  function begin(next: FormState, which: 'new' | 'edit', id: string | null) {
    setForm(next);
    setInitial(JSON.stringify(next));
    setEditingId(id);
    setSlugTouched(which === 'edit');
    setFormErr('');
    v.setErrors({});
    setMode(which);
  }

  function openNew() {
    originalSlug.current = '';
    begin(emptyForm(config, suppliers.find((s) => s.isActive !== false)?.id ?? suppliers[0]?.id ?? ''), 'new', null);
  }

  async function openEdit(id: string) {
    if (!token) return;
    setOpening(id);
    try {
      const d = await adminApi.getProduct(id, token);
      originalSlug.current = d.slug;
      begin(
        {
          supplierId: d.supplier?.id ?? '',
          title: d.title,
          slug: d.slug,
          category: d.category,
          description: d.description,
          location: d.location,
          durationDays: d.durationDays,
          maxGroupSize: d.maxGroupSize,
          priceAmount: d.priceAmount,
          priceCurrency: d.priceCurrency,
          foreignPriceAmount: d.foreignPriceAmount ?? undefined,
          permitFeePerDayAmount: d.permitFeePerDayAmount ?? undefined,
          commissionPercent: d.commissionPercent ?? undefined,
          images: d.images ?? [],
          highlights: (d.highlights ?? []).join('\n'),
        },
        'edit',
        d.id,
      );
    } catch (e) {
      setFlash(e instanceof ApiError ? e.message : 'Could not open that listing.');
    } finally {
      setOpening(null);
    }
  }

  const dirty = mode !== 'closed' && JSON.stringify(form) !== initial;

  function close() {
    if (dirty && !confirm('Discard your unsaved changes?')) return;
    setMode('closed');
  }

  function validate(): Errors<keyof FormState> {
    const highlights = lines(form.highlights);
    const tooHigh = (amount: number | undefined) => (amount !== undefined && amount > MAX_PRICE ? 'That price is too high — check the amount.' : undefined);
    return {
      title: requiredText(form.title, 'a title', { min: 2, max: 160 }),
      supplierId: form.supplierId ? undefined : 'Choose the supplier who operates it.',
      location: requiredText(form.location, 'a location', { min: 2, max: 120 }),
      description: requiredText(form.description, 'a description', { min: 10, max: 20_000 }),
      priceAmount:
        form.priceAmount === undefined
          ? `Set the ${local === 'USD' ? 'USD' : 'Nepali (NPR)'} price.`
          : form.priceAmount === 0
            ? 'Enter a price above zero.'
            : tooHigh(form.priceAmount),
      foreignPriceAmount: form.foreignPriceAmount === 0 ? 'Enter a price above zero, or leave it empty.' : tooHigh(form.foreignPriceAmount),
      permitFeePerDayAmount: tooHigh(form.permitFeePerDayAmount),
      commissionPercent: numberError(form.commissionPercent ?? '', 'the commission', { min: 0, max: 100 }),
      durationDays: numberError(form.durationDays, config.durationLabel.toLowerCase(), { required: true, min: 1, max: 365, integer: true }),
      maxGroupSize: numberError(form.maxGroupSize, config.groupSizeLabel.toLowerCase(), { required: true, min: 1, max: 10_000, integer: true }),
      highlights:
        highlights.length > 30
          ? 'Keep it to 30 highlights or fewer.'
          : highlights.some((h) => h.length > 300)
            ? 'Each highlight must be 300 characters or fewer.'
            : undefined,
      slug:
        optionalText(form.slug, 'the web address', 120) ??
        (form.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)
          ? 'The web address may only use lowercase letters, numbers and single hyphens.'
          : undefined),
    };
  }

  async function save() {
    if (!token) return;
    if (!v.check(validate())) return;
    setFormErr('');
    setSaving(true);

    const base: CreateProductPayload = {
      supplierId: form.supplierId,
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      location: form.location.trim(),
      durationDays: form.durationDays,
      maxGroupSize: form.maxGroupSize,
      priceAmount: form.priceAmount ?? 0,
      priceCurrency: form.priceCurrency,
      images: form.images,
      highlights: lines(form.highlights),
    };

    try {
      if (mode === 'new') {
        await adminApi.createProduct(
          {
            ...base,
            slug: form.slug || undefined,
            foreignPriceAmount: form.foreignPriceAmount,
            permitFeePerDayAmount: form.permitFeePerDayAmount,
            commissionPercent: form.commissionPercent,
          },
          token,
        );
        setFlash(`“${base.title}” is live.`);
      } else if (editingId) {
        // null clears an optional price on the server; undefined would leave it unchanged.
        await adminApi.updateProduct(
          editingId,
          {
            ...base,
            ...(form.slug && form.slug !== originalSlug.current ? { slug: form.slug } : {}),
            foreignPriceAmount: (form.foreignPriceAmount ?? null) as number | undefined,
            permitFeePerDayAmount: (form.permitFeePerDayAmount ?? null) as number | undefined,
            commissionPercent: (form.commissionPercent ?? null) as number | undefined,
          },
          token,
        );
        setFlash(`Saved “${base.title}”.`);
      }
      setMode('closed');
      load();
    } catch (e) {
      setFormErr(e instanceof ApiError ? e.message : 'Saving failed — please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function setVisibility(p: AdminProductRow, visible: boolean) {
    if (!token) return;
    if (!visible && !confirm(`Hide “${p.title}” from the website? You can restore it any time.`)) return;
    try {
      if (visible) await adminApi.updateProduct(p.id, { isActive: true }, token);
      else await adminApi.deleteProduct(p.id, token);
      setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, isActive: visible } : x)));
      setFlash(visible ? `“${p.title}” is visible again.` : `“${p.title}” is hidden.`);
    } catch (e) {
      setFlash(e instanceof ApiError ? e.message : 'That didn’t work — please try again.');
    }
  }

  const counts = useMemo(
    () => ({
      live: products.filter((p) => p.isActive).length,
      hidden: products.filter((p) => !p.isActive).length,
      all: products.length,
    }),
    [products],
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (status === 'all' || (status === 'live' ? p.isActive : !p.isActive)) &&
        (category === 'ALL' || p.category === category) &&
        (!q || p.title.toLowerCase().includes(q) || p.location.toLowerCase().includes(q) || p.slug.includes(q)),
    );
  }, [products, search, category, status]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    v.clear(key);
  };
  const err = (key: keyof FormState) => v.errors[key];
  const activeHighlights = lines(form.highlights);
  const local = form.priceCurrency === 'USD' ? 'USD' : 'NPR';

  return (
    <div>
      <AdminPageHeader
        eyebrow={config.eyebrow}
        title={config.title}
        description={config.description}
        actions={
          <button type="button" onClick={openNew} className="btn btn-primary btn-sm" disabled={loading}>
            <Icon name="plus" className="h-4 w-4" strokeWidth={2.4} /> Add {config.noun}
          </button>
        }
      />

      {flash && (
        <div className="mb-5">
          <Alert tone="success">{flash}</Alert>
        </div>
      )}

      {/* ── Toolbar ── */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block lg:w-80">
          <span className="sr-only">Search</span>
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, place or address…"
            className="field py-2.5 pl-10"
          />
        </label>
        {config.categories.length > 1 && (
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="field py-2.5 lg:w-56" aria-label="Filter by type">
            <option value="ALL">All types</option>
            {config.categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        )}
        <div className="flex border border-sand-300 bg-white p-0.5 lg:ml-auto" role="tablist" aria-label="Visibility">
          {(['live', 'hidden', 'all'] as const).map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={status === s}
              onClick={() => setStatus(s)}
              className={`flex-1 px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] transition-colors lg:flex-none ${
                status === s ? 'bg-navy-800 text-white' : 'text-navy-800/60 hover:text-navy-800'
              }`}
            >
              {s === 'live' ? 'Live' : s === 'hidden' ? 'Hidden' : 'All'} <span className="tabular-nums opacity-60">{counts[s]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── List ── */}
      {loadErr ? (
        <Alert>{loadErr}</Alert>
      ) : loading ? (
        <LoadingBlock label="Loading listings" />
      ) : visible.length === 0 ? (
        <div className="border border-sand-200 bg-white shadow-card">
          <EmptyState
            title={products.length === 0 ? `No ${config.title.toLowerCase()} yet` : 'Nothing matches'}
            body={products.length === 0 ? `Add the first ${config.noun} and it will appear on the website straight away.` : 'Try a different search, type or visibility filter.'}
            action={
              products.length === 0 ? (
                <button type="button" onClick={openNew} className="btn btn-primary btn-sm">
                  <Icon name="plus" className="h-4 w-4" strokeWidth={2.4} /> Add {config.noun}
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="border border-sand-200 bg-white shadow-card">
          <div className="hidden grid-cols-[4.5rem_minmax(0,2.4fr)_minmax(0,1fr)_4.5rem_8rem_6.5rem_15.5rem] gap-4 border-b border-sand-200 px-5 py-3 text-[10px] font-extrabold uppercase tracking-[0.14em] text-navy-800/45 xl:grid">
            <span />
            <span>Listing</span>
            <span>Supplier</span>
            <span>{config.durationUnit}</span>
            <span className="text-right">Price</span>
            <span className="text-center">Upcoming</span>
            <span />
          </div>
          <ul className="divide-y divide-sand-100">
            {visible.map((p) => {
              const cover = p.images?.[0];
              const upcoming = p._count?.departures ?? 0;
              return (
                <li
                  key={p.id}
                  className={`grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 py-4 transition-colors hover:bg-sand-50 sm:px-5 xl:grid-cols-[4.5rem_minmax(0,2.4fr)_minmax(0,1fr)_4.5rem_8rem_6.5rem_15.5rem] ${
                    p.isActive ? '' : 'bg-sand-50/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openEdit(p.id)}
                    className="relative aspect-square w-full overflow-hidden bg-sand-100"
                    aria-label={`Edit ${p.title}`}
                  >
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" loading="lazy" className={`h-full w-full object-cover ${p.isActive ? '' : 'grayscale'}`} />
                    ) : (
                      <span className="flex h-full items-center justify-center text-navy-800/25">
                        <Icon name="hero" className="h-6 w-6" />
                      </span>
                    )}
                    {p.images.length > 1 && (
                      <span className="absolute bottom-1 right-1 bg-navy-950/70 px-1 text-[9px] font-bold text-white">{p.images.length}</span>
                    )}
                  </button>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="info">{categoryInfo(p.category).label}</Badge>
                      {!p.isActive && <Badge tone="neutral">Hidden</Badge>}
                      {p.images.length === 0 && <Badge tone="warning">No photos</Badge>}
                      {p.foreignPriceAmount == null && <Badge tone="brand">No USD price</Badge>}
                    </div>
                    <button type="button" onClick={() => openEdit(p.id)} className="mt-1.5 block max-w-full text-left">
                      <span className="line-clamp-2 font-extrabold leading-snug text-navy-800 hover:text-brand-600">{p.title}</span>
                    </button>
                    <p className="truncate text-xs text-navy-800/50">{p.location}</p>
                  </div>

                  <p className="col-span-2 truncate text-xs font-semibold text-navy-800/60 xl:col-span-1">
                    <span className="xl:hidden">Supplier: </span>
                    {p.supplier.name}
                  </p>
                  <p className="hidden text-sm font-bold tabular-nums text-navy-800 xl:block">{p.durationDays}</p>
                  <div className="col-span-2 flex items-baseline gap-2 xl:col-span-1 xl:block xl:text-right">
                    <p className="font-extrabold tabular-nums text-navy-800">{formatPrice(p.priceAmount, p.priceCurrency)}</p>
                    {p.foreignPriceAmount != null && (
                      <p className="text-xs font-semibold tabular-nums text-navy-800/50">{formatPrice(p.foreignPriceAmount, 'USD')}</p>
                    )}
                  </div>
                  <div className="col-span-2 xl:col-span-1 xl:text-center">
                    <Link
                      href={`/admin/products/${p.id}/departures`}
                      className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${upcoming ? 'text-navy-800' : 'text-amber-700'} hover:text-brand-600`}
                    >
                      <Icon name="calendar" className="h-4 w-4" />
                      {upcoming ? `${upcoming} date${upcoming === 1 ? '' : 's'}` : 'Add dates'}
                    </Link>
                  </div>

                  <div className="col-span-2 flex flex-wrap items-center gap-1.5 xl:col-span-1 xl:flex-nowrap xl:justify-end">
                    <button
                      type="button"
                      onClick={() => openEdit(p.id)}
                      disabled={opening === p.id}
                      className="btn btn-dark btn-sm !px-3 !py-2"
                    >
                      {opening === p.id ? 'Opening…' : 'Edit'}
                    </button>
                    {config.extraAction && (
                      <Link href={`${config.extraAction.hrefBase}/${p.id}`} className="btn btn-light btn-sm !px-3 !py-2">
                        {config.extraAction.label}
                      </Link>
                    )}
                    {p.isActive ? (
                      <>
                        <Link
                          href={`/catalog/${p.slug}`}
                          target="_blank"
                          aria-label={`View ${p.title} on the website`}
                          title="View on the website"
                          className="flex h-8 w-8 items-center justify-center text-navy-800/50 hover:bg-sand-100 hover:text-navy-800"
                        >
                          <Icon name="external" className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setVisibility(p, false)}
                          aria-label={`Hide ${p.title}`}
                          title="Hide from the website"
                          className="flex h-8 w-8 items-center justify-center text-navy-800/50 hover:bg-red-50 hover:text-red-700"
                        >
                          <Icon name="eyeOff" className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setVisibility(p, true)} className="btn btn-light btn-sm !px-3 !py-2">
                        <Icon name="eye" className="h-4 w-4" /> Restore
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* ── Editor ── */}
      <Drawer
        open={mode !== 'closed'}
        onClose={close}
        title={mode === 'new' ? `New ${config.noun}` : form.title || 'Edit listing'}
        subtitle={mode === 'edit' ? `/catalog/${form.slug}` : 'Fill in the essentials — you can add dates straight after.'}
        footer={
          <div className="flex flex-wrap items-center gap-3">
            {mode === 'edit' && editingId && (
              <Link href={`/admin/products/${editingId}/departures`} className="text-xs font-extrabold uppercase tracking-[0.12em] text-navy-800 hover:text-brand-600">
                Manage dates →
              </Link>
            )}
            <span className="ml-auto text-xs font-semibold text-navy-800/45">{dirty ? 'Unsaved changes' : ''}</span>
            <button type="button" onClick={close} className="btn btn-light btn-sm">
              Cancel
            </button>
            <button type="button" onClick={save} disabled={saving} className="btn btn-primary btn-sm">
              {saving ? 'Saving…' : mode === 'new' ? `Publish ${config.noun}` : 'Save changes'}
            </button>
          </div>
        }
      >
        <form
          ref={v.formRef}
          noValidate
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          {formErr && <Alert>{formErr}</Alert>}

          <FormSection step={1} title="The basics" description="What it is, who runs it and where.">
            {config.categories.length > 1 && (
              <Field label="Type" htmlFor="pf-category" required>
                <select id="pf-category" value={form.category} onChange={(e) => set('category', e.target.value)} className="field">
                  {config.categories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Title" htmlFor="pf-title" required error={err('title')}>
              <input
                id="pf-title"
                value={form.title}
                maxLength={160}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : slugify(title) }));
                  v.clear('title', 'slug');
                }}
                placeholder="e.g. Everest Base Camp Trek"
                className="field"
                {...v.invalid('title', 'pf-title')}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Supplier" htmlFor="pf-supplier" required error={err('supplierId')}>
                <select id="pf-supplier" value={form.supplierId} onChange={(e) => set('supplierId', e.target.value)} className="field" {...v.invalid('supplierId', 'pf-supplier')}>
                  <option value="">Choose a supplier…</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Location" htmlFor="pf-location" required error={err('location')}>
                <input
                  id="pf-location"
                  maxLength={120}
                  {...v.invalid('location', 'pf-location')}
                  value={form.location}
                  onChange={(e) => set('location', e.target.value)}
                  placeholder="e.g. Pokhara, Nepal"
                  className="field"
                />
              </Field>
            </div>
            <Field
              label="Description"
              htmlFor="pf-description"
              required
              error={err('description')}
              hint={`${form.description.trim().length} characters · the first sentence is used as the search-engine summary`}
            >
              <textarea
                id="pf-description"
                {...v.invalid('description', 'pf-description')}
                rows={6}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Paint the picture: the route, the views, who it suits and what makes it special."
                className="field resize-y leading-relaxed"
              />
            </Field>
          </FormSection>

          <FormSection step={2} title="Photos" description="Add as many as you like — the first one is the cover on cards and search results.">
            <ImageManager
              images={form.images}
              onChange={(next) => setForm((f) => ({ ...f, images: typeof next === 'function' ? next(f.images) : next }))}
              token={token ?? ''}
            />
          </FormSection>

          <FormSection step={3} title="Pricing" description="Enter normal amounts — no paisa or cents.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`${config.priceLabel} · Nepali visitors`} htmlFor="pf-price" required error={err('priceAmount')}>
                <MoneyInput id="pf-price" currency={local} value={form.priceAmount} onChange={(amount) => set('priceAmount', amount)} placeholder="45000" invalid={Boolean(err('priceAmount'))} />
              </Field>
              <Field label={`${config.priceLabel} · international`} htmlFor="pf-foreign" error={err('foreignPriceAmount')} hint="Leave empty to show “Contact us” to visitors from abroad.">
                <MoneyInput id="pf-foreign" currency="USD" value={form.foreignPriceAmount} onChange={(amount) => set('foreignPriceAmount', amount)} placeholder="350" invalid={Boolean(err('foreignPriceAmount'))} />
              </Field>
              {config.permitFee && (
                <Field label="Permit fee per person per day" htmlFor="pf-permit" error={err('permitFeePerDayAmount')} hint="Added at checkout for the trip’s length. Empty = no permit.">
                  <MoneyInput id="pf-permit" currency="NPR" value={form.permitFeePerDayAmount} onChange={(amount) => set('permitFeePerDayAmount', amount)} placeholder="3000" invalid={Boolean(err('permitFeePerDayAmount'))} />
                </Field>
              )}
              <Field label="Commission override" htmlFor="pf-commission" error={err('commissionPercent')} hint="Empty = use the supplier’s default rate.">
                <div className="relative">
                  <input
                    id="pf-commission"
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={form.commissionPercent ?? ''}
                    onChange={(e) => set('commissionPercent', e.target.value === '' ? undefined : Math.min(100, Math.max(0, Number(e.target.value))))}
                    placeholder="e.g. 12"
                    className="field pr-10"
                    {...v.invalid('commissionPercent', 'pf-commission')}
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-xs font-extrabold text-navy-800/45">%</span>
                </div>
              </Field>
            </div>
            {form.priceAmount !== undefined && (
              <p className="border-l-2 border-brand-500 bg-sand-50 px-4 py-3 text-xs font-semibold text-navy-800/70">
                Travellers will see <strong className="text-navy-800">{formatPrice(form.priceAmount, local)}</strong>
                {form.foreignPriceAmount !== undefined ? (
                  <>
                    {' '}
                    (Nepali) and <strong className="text-navy-800">{formatPrice(form.foreignPriceAmount, 'USD')}</strong> (international)
                  </>
                ) : (
                  ' — international visitors will be asked to get in touch'
                )}
                . Individual departures can override this.
              </p>
            )}
          </FormSection>

          <FormSection step={4} title="Trip details" description="Shown on the listing and used by search filters.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={config.durationLabel} htmlFor="pf-duration" required error={err('durationDays')}>
                <input
                  id="pf-duration"
                  type="number"
                  min={1}
                  max={365}
                  {...v.invalid('durationDays', 'pf-duration')}
                  value={form.durationDays}
                  onChange={(e) => set('durationDays', Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                  className="field"
                />
              </Field>
              <Field label={config.groupSizeLabel} htmlFor="pf-group" required error={err('maxGroupSize')}>
                <input
                  id="pf-group"
                  type="number"
                  min={1}
                  max={10000}
                  {...v.invalid('maxGroupSize', 'pf-group')}
                  value={form.maxGroupSize}
                  onChange={(e) => set('maxGroupSize', Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                  className="field"
                />
              </Field>
            </div>
            {config.quickHighlights && config.quickHighlights.length > 0 && (
              <div>
                <p className="field-label">Quick add</p>
                <div className="flex flex-wrap gap-1.5">
                  {config.quickHighlights.map((item) => {
                    const on = activeHighlights.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          set('highlights', (on ? activeHighlights.filter((l) => l !== item) : [...activeHighlights, item]).join('\n'))
                        }
                        className={`border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                          on ? 'border-navy-800 bg-navy-800 text-white' : 'border-sand-300 bg-white text-navy-800/70 hover:border-navy-800'
                        }`}
                      >
                        {on ? '✓ ' : '+ '}
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <Field label={config.highlightsLabel} htmlFor="pf-highlights" error={err('highlights')} hint={`One per line · ${activeHighlights.length} added`}>
              <textarea
                id="pf-highlights"
                {...v.invalid('highlights', 'pf-highlights')}
                rows={5}
                value={form.highlights}
                onChange={(e) => set('highlights', e.target.value)}
                placeholder={config.highlightsPlaceholder}
                className="field resize-y leading-relaxed"
              />
            </Field>
          </FormSection>

          <FormSection step={5} title="Web address" description="The link travellers share and search engines index.">
            <Field
              label="Address"
              htmlFor="pf-slug"
              error={err('slug')}
              hint={
                mode === 'edit' && form.slug !== originalSlug.current
                  ? 'Changing the address breaks links that people have already shared.'
                  : 'Filled in from the title — edit it if you like.'
              }
            >
              <div className="flex items-stretch">
                <span className="flex items-center border border-r-0 border-sand-300 bg-sand-100 px-3 text-xs font-bold text-navy-800/50">/catalog/</span>
                <input
                  id="pf-slug"
                  maxLength={120}
                  {...v.invalid('slug', 'pf-slug')}
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set('slug', slugify(e.target.value.replace(/\s/g, '-')) + (e.target.value.endsWith('-') ? '-' : ''));
                  }}
                  onBlur={() => set('slug', slugify(form.slug))}
                  placeholder="everest-base-camp-trek"
                  className="field font-mono text-xs"
                />
              </div>
            </Field>
          </FormSection>
        </form>
      </Drawer>
    </div>
  );
}
