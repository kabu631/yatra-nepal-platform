'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { suppliersAdminApi, type Supplier } from '@/lib/api';

const EMPTY: Partial<Supplier> = { name: '', slug: '', email: '', phone: '', description: '', commissionPercent: 15, isActive: true };

export default function AdminSuppliersPage() {
  const { token } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Partial<Supplier>>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    suppliersAdminApi.list(token).then(setSuppliers).finally(() => setLoading(false));
  }, [token]);

  function autoSlug(name: string) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  const set = (k: string, v: string | number | boolean) => setEditing((f) => ({ ...f, [k]: v }));

  function openNew() { setEditing(EMPTY); setShowForm(true); setError(''); }
  function openEdit(s: Supplier) { setEditing(s); setShowForm(true); setError(''); }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editing.id) {
        const updated = await suppliersAdminApi.update(editing.id, editing, token);
        setSuppliers((s) => s.map((x) => (x.id === updated.id ? updated : x)));
      } else {
        const created = await suppliersAdminApi.create(editing, token);
        setSuppliers((s) => [created, ...s]);
      }
      setShowForm(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!token || !confirm(`Delete supplier "${name}"? This cannot be undone.`)) return;
    await suppliersAdminApi.remove(id, token);
    setSuppliers((s) => s.filter((x) => x.id !== id));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Suppliers</h1>
          <p className="text-sm text-gray-500 mt-1">Partner tour operators and service providers</p>
        </div>
        <button onClick={openNew} className="bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
          + Add Supplier
        </button>
      </div>

      {/* Form panel */}
      {showForm && (
        <div className="bg-white rounded-none shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">{editing.id ? 'Edit Supplier' : 'New Supplier'}</h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {error && <p className="col-span-2 text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">{error}</p>}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Name *</label>
              <input required value={editing.name ?? ''} onChange={(e) => { set('name', e.target.value); if (!editing.id) set('slug', autoSlug(e.target.value)); }}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Slug *</label>
              <input required value={editing.slug ?? ''} onChange={(e) => set('slug', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Email *</label>
              <input required type="email" value={editing.email ?? ''} onChange={(e) => set('email', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Phone</label>
              <input value={editing.phone ?? ''} onChange={(e) => set('phone', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Commission % *</label>
              <input required type="number" min={0} max={100} step={0.1}
                value={editing.commissionPercent ?? 15} onChange={(e) => set('commissionPercent', parseFloat(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div className="flex items-center gap-2 mt-5">
              <input type="checkbox" id="active" checked={editing.isActive ?? true} onChange={(e) => set('isActive', e.target.checked)} className="accent-red-600" />
              <label htmlFor="active" className="text-sm text-gray-700 font-medium">Active</label>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
              <textarea value={editing.description ?? ''} onChange={(e) => set('description', e.target.value)} rows={2}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
            <div className="col-span-2 flex gap-3">
              <button type="submit" disabled={saving} className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
                {saving ? 'Saving…' : (editing.id ? 'Save Changes' : 'Create Supplier')}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading&hellip;</div>
      ) : (
        <div className="bg-white rounded-none shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Name</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Email</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Commission</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {suppliers.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-400 font-mono">{s.slug}</p>
                  </td>
                  <td className="px-5 py-3.5 text-gray-500">{s.email}</td>
                  <td className="px-5 py-3.5 text-gray-500">{s.commissionPercent}%</td>
                  <td className="px-5 py-3.5">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-none ${s.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                      {s.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3 justify-end">
                      <button onClick={() => openEdit(s)} className="text-xs text-blue-600 hover:underline font-medium">Edit</button>
                      <button onClick={() => handleDelete(s.id, s.name)} className="text-xs text-red-500 hover:underline font-medium">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
