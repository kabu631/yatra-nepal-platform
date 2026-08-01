'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { adminApi, type DepartureSummary, type ProductDetail, ApiError } from '@/lib/api';
import { formatPrice, formatDate } from '@/lib/format';

interface DepartureForm {
  startDate: string;
  endDate: string;
  totalSlots: number;
  priceAmount: string;
  priceCurrency: string;
}

const EMPTY: DepartureForm = {
  startDate: '', endDate: '', totalSlots: 10, priceAmount: '', priceCurrency: 'NPR',
};

const today = new Date().toISOString().split('T')[0];

export default function DeparturesPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { token } = useAuth();

  const [product,    setProduct]    = useState<ProductDetail | null>(null);
  const [departures, setDepartures] = useState<DepartureSummary[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [form,       setForm]       = useState<DepartureForm>(EMPTY);
  const [editingId,  setEditingId]  = useState<string | null>(null);
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState('');

  const load = useCallback(() => {
    if (!token || !id) return;
    setLoading(true);
    Promise.all([
      adminApi.getProduct(id, token),
      adminApi.listDepartures(id, token),
    ]).then(([prod, deps]) => {
      setProduct(prod);
      setDepartures(deps.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()));
    }).catch(() => setError('Failed to load data'))
      .finally(() => setLoading(false));
  }, [token, id]);

  useEffect(() => { load(); }, [load]);

  function startEdit(dep: DepartureSummary) {
    setEditingId(dep.id);
    setForm({
      startDate:     dep.startDate.slice(0, 10),
      endDate:       dep.endDate.slice(0, 10),
      totalSlots:    dep.totalSlots,
      priceAmount:   dep.priceAmount != null ? String(dep.priceAmount) : '',
      priceCurrency: dep.priceCurrency ?? 'NPR',
    });
    setError('');
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY);
    setError('');
  }

  async function handleSave() {
    if (!token || !id) return;
    setError(''); setSaving(true);
    const payload = {
      startDate:   form.startDate,
      endDate:     form.endDate,
      totalSlots:  form.totalSlots,
      priceAmount: form.priceAmount ? Number(form.priceAmount) : undefined,
      priceCurrency: form.priceAmount ? form.priceCurrency : undefined,
    };
    try {
      if (editingId) {
        await adminApi.updateDeparture(editingId, payload, token);
      } else {
        await adminApi.addDeparture(id, payload, token);
      }
      cancelEdit();
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(depId: string) {
    if (!token || !confirm('Delete this departure? Existing bookings may be affected.')) return;
    await adminApi.deleteDeparture(depId, token).catch(() => {});
    load();
  }

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-none animate-spin" />
    </div>
  );

  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-gray-700 text-xl">←</button>
        <div>
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Departure Dates</p>
          <h1 className="text-xl font-bold text-gray-900">{product?.title ?? id}</h1>
        </div>
        {product && (
          <Link
            href={`/catalog/${product.slug}`}
            target="_blank"
            className="ml-auto text-xs text-red-500 hover:underline"
          >
            View listing ↗
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-none">
          {error}
        </div>
      )}

      {/* Add / Edit form */}
      <div className="bg-white border border-gray-100 rounded-none shadow-sm p-5 mb-6">
        <h2 className="font-bold text-gray-900 mb-4">
          {editingId ? 'Edit Departure' : 'Add New Departure'}
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Start Date *</label>
            <input type="date" value={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value, endDate: f.endDate < e.target.value ? e.target.value : f.endDate }))}
              min={today}
              className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">End Date *</label>
            <input type="date" value={form.endDate}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
              min={form.startDate || today}
              className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Total Slots *</label>
            <input type="number" min={1} value={form.totalSlots}
              onChange={(e) => setForm((f) => ({ ...f, totalSlots: Number(e.target.value) }))}
              className="w-full border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Price Override <span className="font-normal text-gray-400">(blank = use product price)</span>
            </label>
            <div className="flex gap-2">
              <input type="number" min={0} value={form.priceAmount}
                onChange={(e) => setForm((f) => ({ ...f, priceAmount: e.target.value }))}
                placeholder="Leave blank"
                className="flex-1 border border-gray-200 rounded-none px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <select value={form.priceCurrency}
                onChange={(e) => setForm((f) => ({ ...f, priceCurrency: e.target.value }))}
                className="border border-gray-200 rounded-none px-2 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option>NPR</option>
                <option>USD</option>
              </select>
            </div>
          </div>
        </div>
        <div className="flex gap-3 mt-4">
          <button onClick={handleSave} disabled={saving}
            className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold px-5 py-2.5 rounded-none text-sm transition-colors"
          >
            {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Add Departure'}
          </button>
          {editingId && (
            <button onClick={cancelEdit}
              className="text-gray-500 hover:text-gray-700 font-medium text-sm px-4 py-2.5 rounded-none border border-gray-200"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Departures list */}
      <div className="bg-white border border-gray-100 rounded-none shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-50 flex items-center justify-between">
          <h2 className="font-bold text-gray-900">Scheduled Departures</h2>
          <span className="text-xs text-gray-400">{departures.length} total</span>
        </div>
        {departures.length === 0 ? (
          <p className="text-center text-gray-400 py-10 text-sm">No departures yet — add one above.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                <th className="text-left px-5 py-3 font-medium">Start</th>
                <th className="text-left px-5 py-3 font-medium">End</th>
                <th className="text-center px-5 py-3 font-medium">Slots</th>
                <th className="text-center px-5 py-3 font-medium">Booked</th>
                <th className="text-right px-5 py-3 font-medium">Price</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {departures.map((dep) => {
                const isExpired = new Date(dep.endDate) < new Date();
                return (
                  <tr key={dep.id} className={`hover:bg-gray-50 transition-colors ${isExpired ? 'opacity-50' : ''}`}>
                    <td className="px-5 py-3 font-medium text-gray-900">{formatDate(dep.startDate)}</td>
                    <td className="px-5 py-3 text-gray-600">{formatDate(dep.endDate)}</td>
                    <td className="px-5 py-3 text-center text-gray-700">{dep.totalSlots}</td>
                    <td className="px-5 py-3 text-center">
                      <span className={`font-semibold ${dep.bookedSlots > 0 ? 'text-amber-600' : 'text-gray-400'}`}>
                        {dep.bookedSlots ?? 0}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right text-gray-700">
                      {dep.priceAmount != null
                        ? formatPrice(dep.priceAmount, dep.priceCurrency)
                        : <span className="text-gray-400 text-xs">Base price</span>}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3 justify-end">
                        <button onClick={() => startEdit(dep)} className="text-xs text-blue-600 hover:underline">Edit</button>
                        <button onClick={() => handleDelete(dep.id)} className="text-xs text-gray-400 hover:text-red-600 transition-colors">✕</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
