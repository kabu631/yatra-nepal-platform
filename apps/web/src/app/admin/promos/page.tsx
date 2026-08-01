'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/auth-context';
import { formatPrice } from '@/lib/format';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface PromoCode {
  id: string; code: string; description: string | null;
  discountType: 'PERCENT' | 'FIXED'; discountValue: number;
  minBookingAmount: number | null; maxUses: number | null; usedCount: number;
  isActive: boolean; expiresAt: string | null; createdAt: string;
}

const EMPTY_FORM = {
  code: '', description: '', discountType: 'PERCENT' as 'PERCENT' | 'FIXED',
  discountValue: '', minBookingAmount: '', maxUses: '', isActive: true, expiresAt: '',
};

export default function AdminPromosPage() {
  const { token } = useAuth();
  const [promos,   setPromos]   = useState<PromoCode[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId,   setEditId]   = useState<string | null>(null);
  const [form,     setForm]     = useState(EMPTY_FORM);
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState('');

  function load() {
    if (!token) return;
    fetch(`${API}/promo/admin?limit=100`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setPromos(d.data ?? []))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  function openNew() {
    setForm(EMPTY_FORM);
    setEditId(null);
    setShowForm(true);
    setError('');
  }

  function openEdit(p: PromoCode) {
    setForm({
      code:             p.code,
      description:      p.description ?? '',
      discountType:     p.discountType,
      discountValue:    String(p.discountType === 'FIXED' ? p.discountValue / 100 : p.discountValue),
      minBookingAmount: p.minBookingAmount !== null ? String(p.minBookingAmount / 100) : '',
      maxUses:          p.maxUses !== null ? String(p.maxUses) : '',
      isActive:         p.isActive,
      expiresAt:        p.expiresAt ? p.expiresAt.slice(0, 10) : '',
    });
    setEditId(p.id);
    setShowForm(true);
    setError('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      code:             form.code,
      description:      form.description || undefined,
      discountType:     form.discountType,
      discountValue:    form.discountType === 'FIXED'
                          ? Math.round(parseFloat(form.discountValue) * 100)
                          : parseInt(form.discountValue),
      minBookingAmount: form.minBookingAmount ? Math.round(parseFloat(form.minBookingAmount) * 100) : undefined,
      maxUses:          form.maxUses ? parseInt(form.maxUses) : undefined,
      isActive:         form.isActive,
      expiresAt:        form.expiresAt || undefined,
    };

    try {
      const url    = editId ? `${API}/promo/admin/${editId}` : `${API}/promo/admin`;
      const method = editId ? 'PATCH' : 'POST';
      const res    = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify(payload),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.message ?? 'Failed'); }
      setShowForm(false);
      setLoading(true);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(p: PromoCode) {
    await fetch(`${API}/promo/admin/${p.id}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body:    JSON.stringify({ isActive: !p.isActive }),
    });
    setPromos((prev) => prev.map((x) => x.id === p.id ? { ...x, isActive: !x.isActive } : x));
  }

  async function remove(id: string) {
    if (!confirm('Delete this promo code?')) return;
    await fetch(`${API}/promo/admin/${id}`, {
      method:  'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setPromos((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Promo Codes</h1>
          <p className="text-sm text-gray-500 mt-1">{promos.length} code{promos.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={openNew}
          className="bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2 rounded-none transition-colors"
        >
          + New code
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-none border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-gray-900">{editId ? 'Edit' : 'New'} promo code</h2>

          {error && <p className="text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">{error}</p>}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
              <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="SUMMER20" className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500 font-mono" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional internal note" className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
              <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as 'PERCENT' | 'FIXED' })}
                className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500">
                <option value="PERCENT">Percentage (%)</option>
                <option value="FIXED">Fixed amount (NPR)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Value * {form.discountType === 'PERCENT' ? '(1–100%)' : '(NPR)'}
              </label>
              <input required type="number" min={1} max={form.discountType === 'PERCENT' ? 100 : undefined}
                value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min booking (NPR)</label>
              <input type="number" min={0} value={form.minBookingAmount} onChange={(e) => setForm({ ...form, minBookingAmount: e.target.value })}
                placeholder="No minimum" className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max uses</label>
              <input type="number" min={1} value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
                placeholder="Unlimited" className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expires at</label>
              <input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input type="checkbox" id="isActive" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="w-4 h-4 accent-red-600" />
              <label htmlFor="isActive" className="text-sm font-medium text-gray-700">Active</label>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-none text-sm transition-colors">
              {saving ? 'Saving…' : editId ? 'Update' : 'Create'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="text-gray-500 hover:text-gray-700 text-sm font-medium">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-none animate-spin" />
        </div>
      ) : promos.length === 0 ? (
        <div className="text-center py-12 text-gray-400">No promo codes yet.</div>
      ) : (
        <div className="bg-white rounded-none border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Code</th>
                  <th className="px-4 py-3 text-left font-medium">Discount</th>
                  <th className="px-4 py-3 text-left font-medium hidden sm:table-cell">Uses</th>
                  <th className="px-4 py-3 text-left font-medium hidden md:table-cell">Expires</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {promos.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-gray-900">{p.code}</p>
                      {p.description && <p className="text-xs text-gray-400 mt-0.5">{p.description}</p>}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {p.discountType === 'PERCENT'
                        ? `${p.discountValue}%`
                        : formatPrice(p.discountValue, 'NPR')}
                      {p.minBookingAmount && (
                        <p className="text-xs text-gray-400">min {formatPrice(p.minBookingAmount, 'NPR')}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-gray-600">
                      {p.usedCount}{p.maxUses ? ` / ${p.maxUses}` : ''}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-gray-500">
                      {p.expiresAt ? new Date(p.expiresAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleActive(p)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-none ${p.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {p.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(p)} className="text-xs text-blue-600 hover:underline font-medium">Edit</button>
                        <button onClick={() => remove(p.id)} className="text-xs text-red-500 hover:underline font-medium">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
