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
  { value: 'TOUR_PACKAGE',       label: 'Tour Package',       emoji: '🗺️' },
  { value: 'TREKKING',           label: 'Trekking',           emoji: '🥾' },
  { value: 'EXPEDITION',         label: 'Expedition',         emoji: '⛰️' },
  { value: 'ADVENTURE',          label: 'Adventure',          emoji: '🧗' },
  { value: 'SPIRITUAL_CULTURAL', label: 'Spiritual & Cultural', emoji: '🛕' },
  { value: 'TOUR_TRAVEL',        label: 'Tour & Travel',      emoji: '🚌' },
  { value: 'HOTEL',              label: 'Hotel',              emoji: '🏨' },
  { value: 'FLIGHT',             label: 'Flight',             emoji: '✈️' },
  { value: 'BUS',                label: 'Bus',                emoji: '🚍' },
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
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Products</h1>
            <p className="text-sm text-gray-500 mt-0.5">{products.length} listings across all categories</p>
          </div>
          <button
            onClick={openNew}
            className="bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2"
          >
            <span className="text-lg leading-none">+</span> New Product
          </button>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-4 flex-wrap">
          <input
            type="text"
            placeholder="Search by title or location…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[180px] max-w-xs px-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {visible.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <p className="text-3xl mb-3">🏔</p>
                <p className="font-medium">No products found</p>
                <button onClick={openNew} className="mt-3 text-sm text-red-600 hover:underline">
                  Add the first one
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                      <th className="text-left px-4 py-3 font-medium">Product</th>
                      <th className="text-left px-4 py-3 font-medium">Category</th>
                      <th className="text-left px-4 py-3 font-medium">Location</th>
                      <th className="text-center px-4 py-3 font-medium">Days</th>
                      <th className="text-right px-4 py-3 font-medium">Price</th>
                      <th className="text-left px-4 py-3 font-medium">Supplier</th>
                      <th className="px-4 py-3 font-medium text-center">Deps.</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {visible.map((p) => {
                      const cat = CATEGORY_MAP[p.category];
                      return (
                        <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 max-w-[200px]">
                            <p className="font-medium text-gray-900 truncate">{p.title}</p>
                            <p className="text-xs text-gray-400 font-mono">{p.slug}</p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                            {cat?.emoji ?? '🌏'} {cat?.label ?? p.category}
                          </td>
                          <td className="px-4 py-3 text-gray-600 max-w-[120px] truncate">{p.location}</td>
                          <td className="px-4 py-3 text-center text-gray-700">{p.durationDays}</td>
                          <td className="px-4 py-3 text-right font-semibold text-gray-900 whitespace-nowrap">
                            {formatPrice(p.priceAmount, p.priceCurrency)}
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap max-w-[120px] truncate">
                            {p.supplier.name}
                          </td>
                          <td className="px-4 py-3 text-center text-gray-500 text-xs">
                            {p.departures?.length ?? 0}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 justify-end">
                              <button
                                onClick={() => openEdit(p)}
                                className="text-xs text-blue-600 hover:underline font-medium"
                              >
                                Edit
                              </button>
                              <Link
                                href={`/catalog/${p.slug}`}
                                target="_blank"
                                className="text-xs text-red-500 hover:underline"
                              >
                                View ↗
                              </Link>
                              <button
                                onClick={() => handleDelete(p.id, p.title)}
                                className="text-xs text-gray-400 hover:text-red-600 transition-colors"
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
        <div className="w-[420px] shrink-0">
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">
                {panel === 'new' ? 'New Product' : `Edit: ${editing?.title ?? ''}`}
              </h2>
              <button onClick={() => setPanel('closed')} className="text-gray-400 hover:text-gray-700 text-xl leading-none">×</button>
            </div>

            <div className="p-5 space-y-4">
              {formErr && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">
                  {formErr}
                </div>
              )}

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>
                  ))}
                </select>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Everest Base Camp Trek"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              {/* Supplier */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Supplier *</label>
                <select
                  value={form.supplierId}
                  onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="">— Select supplier —</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Location *</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="e.g. Kathmandu to EBC"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description *</label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Full description of the product…"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                />
              </div>

              {/* Duration + Group Size */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Duration (days) *</label>
                  <input
                    type="number" min={1}
                    value={form.durationDays}
                    onChange={(e) => setForm((f) => ({ ...f, durationDays: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Max Group Size *</label>
                  <input
                    type="number" min={1}
                    value={form.maxGroupSize}
                    onChange={(e) => setForm((f) => ({ ...f, maxGroupSize: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              {/* Price */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">🇳🇵 Nepali Price (paisa) *</label>
                    <input
                      type="number" min={0}
                      value={form.priceAmount}
                      onChange={(e) => setForm((f) => ({ ...f, priceAmount: Number(e.target.value) }))}
                      placeholder="e.g. 450000 = NPR 4,500"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                  <div className="flex items-end">
                    <div className="w-full border border-gray-100 rounded-xl px-3 py-2 text-sm text-gray-400 bg-gray-50">NPR</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">🌍 International Price (cents)</label>
                    <input
                      type="number" min={0}
                      value={(form as any).foreignPriceAmount ?? ''}
                      onChange={(e) => setForm((f) => ({ ...f, foreignPriceAmount: e.target.value ? Number(e.target.value) : undefined } as any))}
                      placeholder="e.g. 45000 = USD 450"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                  <div className="flex items-end">
                    <div className="w-full border border-gray-100 rounded-xl px-3 py-2 text-sm text-gray-400 bg-gray-50">USD</div>
                  </div>
                </div>
                <p className="text-[11px] text-gray-400">Leave International Price blank to show &ldquo;Contact us&rdquo; to foreign visitors.</p>
              </div>

              {/* Permit Fee */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Permit Fee per day (paisa) <span className="font-normal text-gray-400">(optional — e.g. 300000 = NPR 3,000/day)</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number" min={0}
                    value={form.permitFeePerDayAmount ?? ''}
                    onChange={(e) => setForm((f) => ({ ...f, permitFeePerDayAmount: e.target.value ? Number(e.target.value) : undefined }))}
                    placeholder="e.g. 300000 = NPR 3,000"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <div className="flex items-center border border-gray-100 rounded-xl px-3 py-2 text-sm text-gray-400 bg-gray-50">NPR / person / day</div>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">Added automatically to NPR bookings based on the departure date range. Leave blank if no permit is required.</p>
              </div>

              {/* Commission */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Commission % <span className="font-normal text-gray-400">(overrides supplier default)</span>
                </label>
                <input
                  type="number" min={0} max={100} step={0.5}
                  value={form.commissionPercent ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, commissionPercent: e.target.value ? Number(e.target.value) : undefined }))}
                  placeholder="Leave blank to use supplier default"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              {/* Highlights */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Highlights <span className="font-normal text-gray-400">(one per line)</span>
                </label>
                <textarea
                  rows={4}
                  value={hlInput}
                  onChange={(e) => setHlInput(e.target.value)}
                  placeholder={"Views of Everest\nKhumbu icefall crossing\nTeahouse accommodation"}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none font-mono"
                />
              </div>

              {/* Images */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Image URLs <span className="font-normal text-gray-400">(one per line)</span>
                </label>
                <textarea
                  rows={3}
                  value={imgInput}
                  onChange={(e) => setImgInput(e.target.value)}
                  placeholder="https://example.com/image1.jpg"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none font-mono"
                />
              </div>

              {/* Custom slug */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  URL Slug <span className="font-normal text-gray-400">(auto-generated if blank)</span>
                </label>
                <input
                  type="text"
                  value={form.slug ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value || undefined }))}
                  placeholder="everest-base-camp-trek"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>

              {/* Save */}
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-colors mt-2"
              >
                {saving ? 'Saving…' : panel === 'new' ? 'Create Product' : 'Save Changes'}
              </button>

              {panel === 'edit' && editing && (
                <Link
                  href={`/admin/products/${editing.id}/departures`}
                  className="block text-center text-sm text-blue-600 hover:underline font-medium mt-1"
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
