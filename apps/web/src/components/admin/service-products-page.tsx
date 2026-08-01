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
import ImageManager from './image-manager';

// â”€â”€ Per-service configuration â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export interface ServiceConfig {
  title: string;
  description: string;
  icon: string;
  categories: { value: string; label: string; emoji: string }[];
  defaultCategory: string;
  // Form label overrides
  durationLabel: string;
  durationUnit: string;
  priceLabel: string;
  groupSizeLabel: string;
  highlightsLabel: string;
  highlightsPlaceholder: string;
  // Optional quick-pick chips shown above highlights textarea
  quickHighlights?: string[];
  // Optional extra link shown in the actions column
  extraAction?: { label: string; hrefBase: string };
}

// â”€â”€ Shared CRUD page â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface FormState extends CreateProductPayload {
  _hlInput: string;
}

function makeEmpty(config: ServiceConfig, firstSupplierId: string): FormState {
  return {
    supplierId:    firstSupplierId,
    title:         '',
    slug:          '',
    category:      config.defaultCategory,
    description:   '',
    location:      '',
    durationDays:  1,
    priceAmount:   0,
    priceCurrency: 'NPR',
    maxGroupSize:  10,
    images:        [],
    highlights:    [],
    commissionPercent: undefined,
    _hlInput: '',
  };
}

export default function ServiceProductsPage({ config }: { config: ServiceConfig }) {
  const { token } = useAuth();
  const [products,  setProducts]  = useState<ProductCard[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');

  const [panel,   setPanel]   = useState<'closed' | 'new' | 'edit'>('closed');
  const [editing, setEditing] = useState<ProductDetail | null>(null);
  const [form,    setForm]    = useState<FormState>(makeEmpty(config, ''));
  const [saving,  setSaving]  = useState(false);
  const [formErr, setFormErr] = useState('');

  const categoryValues = config.categories.map((c) => c.value);

  const load = useCallback(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([
      adminApi.getProducts(token),
      suppliersAdminApi.list(token),
    ]).then(([prods, sups]) => {
      setProducts(prods.filter((p) => categoryValues.includes(p.category)));
      setSuppliers(sups);
    }).finally(() => setLoading(false));
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  function openNew() {
    setForm(makeEmpty(config, suppliers[0]?.id ?? ''));
    setEditing(null); setFormErr('');
    setPanel('new');
  }

  function openEdit(p: ProductCard) {
    if (!token) return;
    adminApi.getProduct(p.id, token).then((detail) => {
      setEditing(detail);
      setForm({
        supplierId:        detail.supplier?.id ?? '',
        title:             detail.title,
        slug:              detail.slug,
        category:          detail.category,
        description:       detail.description,
        location:          detail.location,
        durationDays:      detail.durationDays,
        priceAmount:       detail.priceAmount,
        priceCurrency:     detail.priceCurrency,
        maxGroupSize:      detail.maxGroupSize,
        images:            detail.images ?? [],
        highlights:        detail.highlights ?? [],
        commissionPercent: detail.commissionPercent ?? undefined,
        _hlInput:          (detail.highlights ?? []).join('\n'),
      });
      setFormErr('');
      setPanel('edit');
    }).catch(() => setFormErr('Failed to load details'));
  }

  async function handleDelete(id: string, title: string) {
    if (!token || !confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await adminApi.deleteProduct(id, token);
      // Remove immediately from local state; it will be isActive:false in the DB
      setProducts((ps) => ps.filter((p) => p.id !== id));
    } catch (e) {
      alert(e instanceof ApiError ? e.message : 'Delete failed. Please try again.');
    }
  }

  async function handleSave() {
    if (!token) return;
    setFormErr(''); setSaving(true);
    const payload: CreateProductPayload = {
      supplierId:        form.supplierId,
      title:             form.title,
      slug:              form.slug || undefined,
      category:          form.category,
      description:       form.description,
      location:          form.location,
      durationDays:      form.durationDays,
      priceAmount:       form.priceAmount,
      priceCurrency:     form.priceCurrency,
      maxGroupSize:      form.maxGroupSize,
      images:            form.images,
      highlights:        form._hlInput.split('\n').map((s) => s.trim()).filter(Boolean),
      commissionPercent: form.commissionPercent,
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

  function toggleQuickHighlight(item: string) {
    setForm((f) => {
      const lines = f._hlInput.split('\n').map((s) => s.trim()).filter(Boolean);
      const exists = lines.includes(item);
      const updated = exists ? lines.filter((l) => l !== item) : [...lines, item];
      return { ...f, _hlInput: updated.join('\n') };
    });
  }

  const activeHighlights = form._hlInput.split('\n').map((s) => s.trim()).filter(Boolean);

  // Only show active products; soft-deleted ones are hidden (isActive: false)
  const activeProducts = products.filter((p) => p.isActive !== false);
  const visible = search.trim()
    ? activeProducts.filter((p) =>
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.location.toLowerCase().includes(search.toLowerCase()))
    : activeProducts;

  return (
    <div className="flex gap-6">
      {/* â”€â”€ List â”€â”€ */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {config.icon} {config.title}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">{config.description}</p>
          </div>
          <button
            onClick={openNew}
            className="bg-[#FF5B00] hover:bg-[#e05000] text-white text-sm font-semibold px-4 py-2.5 rounded-none transition-colors flex items-center gap-2"
          >
            <span className="text-lg leading-none">+</span> Add New
          </button>
        </div>

        <input
          type="text"
          placeholder={`Search ${config.title.toLowerCase()}â€¦`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm mb-5 px-4 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
        />

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
          </div>
        ) : (
          <div className="bg-white rounded-none shadow-sm border border-gray-100 overflow-hidden">
            {visible.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <p className="text-4xl mb-3">{config.icon}</p>
                <p className="font-medium text-gray-500">No {config.title.toLowerCase()} yet</p>
                <button onClick={openNew} className="mt-3 text-sm text-[#FF5B00] hover:underline">
                  Add the first one â†’
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                      <th className="text-left px-4 py-3 font-medium">Name</th>
                      <th className="text-left px-4 py-3 font-medium">Type</th>
                      <th className="text-left px-4 py-3 font-medium">Location</th>
                      <th className="text-center px-4 py-3 font-medium">{config.durationUnit}</th>
                      <th className="text-right px-4 py-3 font-medium">Price</th>
                      <th className="text-left px-4 py-3 font-medium">Supplier</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {visible.map((p) => {
                      const cat = config.categories.find((c) => c.value === p.category);
                      return (
                        <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 max-w-[200px]">
                            <p className="font-semibold text-gray-900 truncate">{p.title}</p>
                            <p className="text-xs text-gray-400 font-mono">{p.slug}</p>
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {cat ? `${cat.emoji} ${cat.label}` : p.category}
                          </td>
                          <td className="px-4 py-3 text-gray-600 max-w-[140px] truncate">{p.location}</td>
                          <td className="px-4 py-3 text-center text-gray-700">{p.durationDays}</td>
                          <td className="px-4 py-3 text-right font-semibold text-gray-900 whitespace-nowrap">
                            {formatPrice(p.priceAmount, p.priceCurrency)}
                          </td>
                          <td className="px-4 py-3 text-gray-600 max-w-[120px] truncate">{p.supplier.name}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 justify-end whitespace-nowrap">
                              <button onClick={() => openEdit(p)} className="text-xs text-blue-600 hover:underline font-medium">Edit</button>
                              {config.extraAction && (
                                <Link href={`${config.extraAction.hrefBase}/${p.id}`} className="text-xs text-purple-600 hover:underline font-medium">
                                  {config.extraAction.label}
                                </Link>
                              )}
                              <Link href={`/catalog/${p.slug}`} target="_blank" className="text-xs text-red-500 hover:underline">View â†—</Link>
                              <button onClick={() => handleDelete(p.id, p.title)} className="text-xs text-gray-400 hover:text-[#FF5B00] transition-colors">âœ•</button>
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

      {/* â”€â”€ Side Panel â”€â”€ */}
      {panel !== 'closed' && (
        <div className="w-[400px] shrink-0">
          <div className="bg-white border border-gray-100 rounded-none shadow-sm sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">
                {panel === 'new' ? `New ${config.title.replace(/s$/, '')}` : 'Edit'}
              </h2>
              <button onClick={() => setPanel('closed')} className="text-gray-400 hover:text-gray-700 text-xl">Ã—</button>
            </div>

            <div className="p-5 space-y-4">
              {formErr && (
                <div className="bg-[#FFF4EE] border border-[#FF5B00]/30 text-red-700 text-sm px-3 py-2 rounded-lg">{formErr}</div>
              )}

              {/* Category */}
              {config.categories.length > 1 && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Type *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                  >
                    {config.categories.map((c) => (
                      <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Name / Title *</label>
                <input
                  type="text" value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder={`e.g. ${config.categories[0]?.label}`}
                  className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                />
              </div>

              {/* Supplier */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Supplier *</label>
                <select
                  value={form.supplierId}
                  onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))}
                  className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                >
                  <option value="">â€” Select supplier â€”</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Location *</label>
                <input
                  type="text" value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description *</label>
                <textarea
                  rows={4} value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] resize-none"
                />
              </div>

              {/* Duration + Group Size */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">{config.durationLabel} *</label>
                  <input
                    type="number" min={1} value={form.durationDays}
                    onChange={(e) => setForm((f) => ({ ...f, durationDays: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">{config.groupSizeLabel} *</label>
                  <input
                    type="number" min={1} value={form.maxGroupSize}
                    onChange={(e) => setForm((f) => ({ ...f, maxGroupSize: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                  />
                </div>
              </div>

              {/* Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">{config.priceLabel} *</label>
                  <input
                    type="number" min={0} value={form.priceAmount}
                    onChange={(e) => setForm((f) => ({ ...f, priceAmount: Number(e.target.value) }))}
                    placeholder="Amount in paisa/cents"
                    className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    = {form.priceCurrency} {(form.priceAmount / 100).toLocaleString()}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Currency</label>
                  <select
                    value={form.priceCurrency}
                    onChange={(e) => setForm((f) => ({ ...f, priceCurrency: e.target.value }))}
                    className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                  >
                    <option value="NPR">NPR</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>

              {/* Quick Highlights */}
              {config.quickHighlights && config.quickHighlights.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">Quick Add Features</label>
                  <div className="flex flex-wrap gap-1.5">
                    {config.quickHighlights.map((item) => {
                      const active = activeHighlights.includes(item);
                      return (
                        <button
                          key={item} type="button"
                          onClick={() => toggleQuickHighlight(item)}
                          className={`text-xs px-2.5 py-1 rounded-none border transition-colors ${
                            active
                              ? 'bg-[#FF5B00] text-white border-[#FF5B00]'
                              : 'bg-white text-gray-600 border-gray-200 hover:border-[#FF5B00]'
                          }`}
                        >
                          {active ? 'âœ“ ' : ''}{item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Highlights */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {config.highlightsLabel} <span className="font-normal text-gray-400">(one per line)</span>
                </label>
                <textarea
                  rows={4} value={form._hlInput}
                  onChange={(e) => setForm((f) => ({ ...f, _hlInput: e.target.value }))}
                  placeholder={config.highlightsPlaceholder}
                  className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] resize-none font-mono"
                />
              </div>

              {/* Images */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Photos</label>
                <ImageManager
                  images={form.images}
                  onChange={(imgs) => setForm((f) => ({ ...f, images: imgs }))}
                  token={token ?? ''}
                />
              </div>

              {/* Commission */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Commission % <span className="font-normal text-gray-400">(blank = supplier default)</span>
                </label>
                <input
                  type="number" min={0} max={100} step={0.5}
                  value={form.commissionPercent ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, commissionPercent: e.target.value ? Number(e.target.value) : undefined }))}
                  className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                />
              </div>

              <button
                onClick={handleSave} disabled={saving}
                className="w-full bg-[#FF5B00] hover:bg-[#e05000] disabled:opacity-60 text-white font-bold py-3 rounded-none transition-colors mt-2"
              >
                {saving ? 'Savingâ€¦' : panel === 'new' ? `Create ${config.title.replace(/s$/, '')}` : 'Save Changes'}
              </button>

              {panel === 'edit' && editing && (
                <Link
                  href={`/admin/products/${editing.id}/departures`}
                  className="block text-center text-sm text-blue-600 hover:underline font-medium"
                >
                  Manage Availability / Dates â†’
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}