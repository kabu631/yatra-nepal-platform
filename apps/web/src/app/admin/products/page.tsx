'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import {
  adminApi, suppliersAdminApi,
  type ProductCard, type ProductDetail, type Supplier, type CreateProductPayload,
  ApiError,
} from '@/lib/api';
import { formatPrice } from '@/lib/format';

const CATEGORIES = [
  { value: 'TOUR_PACKAGE',       label: 'Tour Package',       tag: 'Tour' },
  { value: 'TREKKING',           label: 'Trekking',           tag: 'Trek' },
  { value: 'EXPEDITION',         label: 'Expedition',         tag: 'Expedition' },
  { value: 'ADVENTURE',          label: 'Adventure',          tag: 'Adventure' },
  { value: 'SPIRITUAL_CULTURAL', label: 'Spiritual & Cultural', tag: 'Spiritual' },
  { value: 'TOUR_TRAVEL',        label: 'Tour & Travel',      tag: 'Bus' },
  { value: 'HOTEL',              label: 'Hotel',              tag: 'Hotel' },
  { value: 'FLIGHT',             label: 'Flight',             tag: 'Flight' },
  { value: 'BUS',                label: 'Bus',                tag: 'Bus' },
];

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.value, c]));

const EMPTY_FORM: CreateProductPayload = {
  supplierId: '',
  title: '',
  slug: '',
  category: 'TOUR_PACKAGE',
  description: '',
  location: '',
  durationDays: 1,
  priceAmount: 0,
  priceCurrency: 'NPR',
  foreignPriceAmount: undefined,
  permitFeePerDayAmount: undefined,
  maxGroupSize: 10,
  images: [],
  highlights: [],
  commissionPercent: undefined,
};

export default function AdminProductsPage() {
  const { token } = useAuth();
  const [products,  setProducts]  = useState<ProductCard[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [catFilter, setCatFilter] = useState('ALL');

  // Panel state
  const [panel,     setPanel]     = useState<'closed' | 'new' | 'edit'>('closed');
  const [editing,   setEditing]   = useState<ProductDetail | null>(null);
  const [form,      setForm]      = useState<CreateProductPayload>(EMPTY_FORM);
  const [imgInput,  setImgInput]  = useState('');
  const [hlInput,   setHlInput]   = useState('');
  const [saving,    setSaving]    = useState(false);
  const [formErr,   setFormErr]   = useState('');

  const load = useCallback(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([
      adminApi.getProducts(token),
      suppliersAdminApi.list(token),
    ]).then(([prods, sups]) => {
      setProducts(prods);
      setSuppliers(sups);
    }).finally(() => setLoading(false));
  }, [token]);

  useEffect(() => { load(); }, [load]);

  function openNew() {
    const firstSupplier = suppliers[0]?.id ?? '';
    setForm({ ...EMPTY_FORM, supplierId: firstSupplier });
    setImgInput(''); setHlInput('');
    setEditing(null); setFormErr('');
    setPanel('new');
  }

  function openEdit(p: ProductCard) {
    if (!token) return;
    adminApi.getProduct(p.id, token).then((detail) => {
      setEditing(detail);
      setForm({
        supplierId:           detail.supplier?.id ?? '',
        title:                detail.title,
        slug:                 detail.slug,
        category:             detail.category,
        description:          detail.description,
        location:             detail.location,
        durationDays:         detail.durationDays,
        priceAmount:          detail.priceAmount,
        priceCurrency:        detail.priceCurrency,
        foreignPriceAmount:   detail.foreignPriceAmount ?? undefined,
        permitFeePerDayAmount: detail.permitFeePerDayAmount ?? undefined,
        maxGroupSize:         detail.maxGroupSize,
        images:               detail.images ?? [],
        highlights:           detail.highlights ?? [],
        commissionPercent:    detail.commissionPercent ?? undefined,
      });
      setImgInput((detail.images ?? []).join('\n'));
      setHlInput((detail.highlights ?? []).join('\n'));
      setFormErr('');
      setPanel('edit');
    }).catch(() => setFormErr('Failed to load product details'));
  }

  async function handleDelete(id: string, title: string) {
    if (!token || !confirm(`Delete "${title}"? This cannot be undone.`)) return;
    await adminApi.deleteProduct(id, token);
    setProducts((ps) => ps.filter((p) => p.id !== id));
  }

  async function handleSave() {
    if (!token) return;
    setFormErr(''); setSaving(true);

    const payload: CreateProductPayload = {
      ...form,
      images:     imgInput.split('\n').map((s) => s.trim()).filter(Boolean),
      highlights: hlInput.split('\n').map((s) => s.trim()).filter(Boolean),
    };

    try {
      if (panel === 'new') {
        await adminApi.createProduct(payload, token);
      } else if (editing) {
        await adminApi.updateProduct(editing.id, payload, token);
      }
      setPanel('closed');
      load();
    } catch (e) {
      setFormErr(e instanceof ApiError ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  const visible = products.filter((p) => {
    const matchCat  = catFilter === 'ALL' || p.category === catFilter;
    const matchText = !search.trim() ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.location.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchText;
  });

  return (
    <div className="flex gap-6">
      {/* ── Main list ── */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-none bg-[#19284D] text-[#FF5B00] text-[10px] font-extrabold uppercase tracking-wider mb-1">
              Catalog Management
            </div>
            <h1 className="text-2xl sm:text-3xl font-heading font-bold text-[#19284D] tracking-tight">
              All Products &amp; Services
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{products.length} active tour, flight, bus &amp; hotel listings</p>
          </div>

          <button
            onClick={openNew}
            className="bg-[#FF5B00] hover:bg-[#e05000] text-white text-xs font-extrabold px-5 py-3 rounded-none transition-colors uppercase tracking-wider shadow-xs cursor-pointer flex items-center justify-center gap-2"
          >
            <span className="text-base font-bold leading-none">+</span> Create New Product
          </button>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-5 flex-wrap">
          <input
            type="text"
            placeholder="Search by title or location…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] max-w-xs px-4 py-2.5 border border-slate-300 rounded-none text-xs font-semibold focus:outline-none focus:border-[#FF5B00] bg-white"
          />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="border border-slate-300 rounded-none px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider bg-white text-[#19284D] focus:outline-none focus:border-[#FF5B00]"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
          </div>
        ) : (
          <div className="bg-white rounded-none shadow-xs border border-slate-200 overflow-hidden">
            {visible.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <p className="font-heading font-bold text-lg text-[#19284D] mb-1">No products found</p>
                <p className="text-xs text-slate-500 mb-4">Try adjusting your search criteria or category filter.</p>
                <button onClick={openNew} className="text-xs font-extrabold text-[#FF5B00] hover:underline uppercase tracking-wider cursor-pointer">
                  + Add First Product
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#19284D] text-white text-[11px] font-extrabold uppercase tracking-wider">
                      <th className="text-left px-5 py-3">Product Title</th>
                      <th className="text-left px-5 py-3">Category</th>
                      <th className="text-left px-5 py-3">Location</th>
                      <th className="text-center px-5 py-3">Days</th>
                      <th className="text-right px-5 py-3">Price</th>
                      <th className="text-left px-5 py-3">Supplier</th>
                      <th className="px-5 py-3 text-center">Departures</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visible.map((p) => {
                      const cat = CATEGORY_MAP[p.category];
                      return (
                        <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-5 py-3.5 max-w-[220px]">
                            <p className="font-bold text-[#19284D] truncate">{p.title}</p>
                            <p className="text-[11px] text-slate-400 font-mono truncate">{p.slug}</p>
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-[#F5F7FA] text-[#19284D] border border-slate-200">
                              {cat?.tag ?? p.category}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600 max-w-[140px] truncate text-xs">{p.location}</td>
                          <td className="px-5 py-3.5 text-center font-bold text-[#19284D] text-xs">{p.durationDays}</td>
                          <td className="px-5 py-3.5 text-right font-heading font-extrabold text-[#19284D] whitespace-nowrap">
                            {formatPrice(p.priceAmount, p.priceCurrency)}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap max-w-[140px] truncate text-xs">
                            {p.supplier.name}
                          </td>
                          <td className="px-5 py-3.5 text-center font-bold text-slate-600 text-xs">
                            {p.departures?.length ?? 0}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2.5 justify-end">
                              <button
                                onClick={() => openEdit(p)}
                                className="text-xs font-extrabold text-[#19284D] hover:text-[#FF5B00] uppercase tracking-wider cursor-pointer"
                              >
                                Edit
                              </button>
                              <Link
                                href={`/catalog/${p.slug}`}
                                target="_blank"
                                className="text-xs font-extrabold text-[#FF5B00] hover:underline uppercase tracking-wider"
                              >
                                View ↗
                              </Link>
                              <button
                                onClick={() => handleDelete(p.id, p.title)}
                                className="text-xs text-slate-400 hover:text-red-600 transition-colors font-bold cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Side Panel ── */}
      {panel !== 'closed' && (
        <div className="w-[440px] shrink-0">
          <div className="bg-white border border-slate-200 rounded-none shadow-md sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#19284D] text-white">
              <h2 className="font-heading font-bold text-sm uppercase tracking-wider text-white">
                {panel === 'new' ? 'Create New Product' : `Edit: ${editing?.title ?? ''}`}
              </h2>
              <button onClick={() => setPanel('closed')} className="text-slate-300 hover:text-white text-lg font-bold cursor-pointer">✕</button>
            </div>

            <div className="p-6 space-y-4">
              {formErr && (
                <div className="bg-red-50 border border-red-300 text-red-800 text-xs font-bold px-3.5 py-2.5 rounded-none">
                  {formErr}
                </div>
              )}

              {/* Category */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-bold bg-white text-[#19284D] focus:outline-none focus:border-[#FF5B00]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Everest Base Camp Luxury Trek"
                  className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-[#FF5B00]"
                />
              </div>

              {/* Supplier */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">Supplier / Operator *</label>
                <select
                  value={form.supplierId}
                  onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))}
                  className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-bold bg-white text-[#19284D] focus:outline-none focus:border-[#FF5B00]"
                >
                  <option value="">— Select supplier —</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">Location *</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="e.g. Solukhumbu, Everest Region"
                  className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-[#FF5B00]"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Comprehensive description of the tour or service…"
                  className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs focus:outline-none focus:border-[#FF5B00] resize-none"
                />
              </div>

              {/* Duration + Group Size */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">Duration (days) *</label>
                  <input
                    type="number" min={1}
                    value={form.durationDays}
                    onChange={(e) => setForm((f) => ({ ...f, durationDays: Number(e.target.value) }))}
                    className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-bold focus:outline-none focus:border-[#FF5B00]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">Max Group Size *</label>
                  <input
                    type="number" min={1}
                    value={form.maxGroupSize}
                    onChange={(e) => setForm((f) => ({ ...f, maxGroupSize: Number(e.target.value) }))}
                    className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-bold focus:outline-none focus:border-[#FF5B00]"
                  />
                </div>
              </div>

              {/* Price */}
              <div className="space-y-3 border-t border-b border-slate-100 py-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">Nepali Price (paisa) *</label>
                    <input
                      type="number" min={0}
                      value={form.priceAmount}
                      onChange={(e) => setForm((f) => ({ ...f, priceAmount: Number(e.target.value) }))}
                      placeholder="450000 = NPR 4,500"
                      className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-bold focus:outline-none focus:border-[#FF5B00]"
                    />
                  </div>
                  <div className="flex items-end">
                    <div className="w-full border border-slate-200 rounded-none px-3.5 py-2 text-xs font-bold text-slate-500 bg-slate-50">NPR</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">Intl. Price (cents)</label>
                    <input
                      type="number" min={0}
                      value={(form as any).foreignPriceAmount ?? ''}
                      onChange={(e) => setForm((f) => ({ ...f, foreignPriceAmount: e.target.value ? Number(e.target.value) : undefined } as any))}
                      placeholder="45000 = USD 450"
                      className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-bold focus:outline-none focus:border-[#FF5B00]"
                    />
                  </div>
                  <div className="flex items-end">
                    <div className="w-full border border-slate-200 rounded-none px-3.5 py-2 text-xs font-bold text-slate-500 bg-slate-50">USD</div>
                  </div>
                </div>
              </div>

              {/* Permit Fee */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                  Permit Fee / day (paisa)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number" min={0}
                    value={form.permitFeePerDayAmount ?? ''}
                    onChange={(e) => setForm((f) => ({ ...f, permitFeePerDayAmount: e.target.value ? Number(e.target.value) : undefined }))}
                    placeholder="300000 = NPR 3,000"
                    className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-bold focus:outline-none focus:border-[#FF5B00]"
                  />
                  <div className="flex items-center border border-slate-200 rounded-none px-3.5 py-2 text-[11px] font-bold text-slate-500 bg-slate-50">NPR / person / day</div>
                </div>
              </div>

              {/* Commission */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                  Commission % Override
                </label>
                <input
                  type="number" min={0} max={100} step={0.5}
                  value={form.commissionPercent ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, commissionPercent: e.target.value ? Number(e.target.value) : undefined }))}
                  placeholder="Leave blank for supplier default"
                  className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-bold focus:outline-none focus:border-[#FF5B00]"
                />
              </div>

              {/* Highlights */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                  Highlights <span className="font-normal text-slate-400 lowercase">(one line each)</span>
                </label>
                <textarea
                  rows={3}
                  value={hlInput}
                  onChange={(e) => setHlInput(e.target.value)}
                  placeholder={"Panoramas of Everest\nSherpa heritage guided tour\nLuxury teahouses"}
                  className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs focus:outline-none focus:border-[#FF5B00] resize-none font-mono"
                />
              </div>

              {/* Images */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                  Image URLs <span className="font-normal text-slate-400 lowercase">(one line each)</span>
                </label>
                <textarea
                  rows={3}
                  value={imgInput}
                  onChange={(e) => setImgInput(e.target.value)}
                  placeholder="https://example.com/tour-image.jpg"
                  className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs focus:outline-none focus:border-[#FF5B00] resize-none font-mono"
                />
              </div>

              {/* Custom slug */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                  URL Slug <span className="font-normal text-slate-400 lowercase">(auto-generated if empty)</span>
                </label>
                <input
                  type="text"
                  value={form.slug ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value || undefined }))}
                  placeholder="everest-base-camp-trek"
                  className="w-full border border-slate-300 rounded-none px-3.5 py-2 text-xs font-mono focus:outline-none focus:border-[#FF5B00]"
                />
              </div>

              {/* Save */}
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full bg-[#FF5B00] hover:bg-[#e05000] disabled:opacity-60 text-white font-extrabold text-xs uppercase tracking-wider py-3.5 rounded-none transition-colors mt-2 shadow-xs cursor-pointer"
              >
                {saving ? 'Saving Product…' : panel === 'new' ? 'Create Product' : 'Save Product Changes'}
              </button>

              {panel === 'edit' && editing && (
                <Link
                  href={`/admin/products/${editing.id}/departures`}
                  className="block text-center text-xs font-extrabold text-[#19284D] hover:text-[#FF5B00] uppercase tracking-wider mt-2"
                >
                  Manage Departure Dates →
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

