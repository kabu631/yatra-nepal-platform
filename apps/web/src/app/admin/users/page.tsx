'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { usersAdminApi, type AdminUser, ApiError } from '@/lib/api';

const ROLES = ['CUSTOMER', 'ADMIN', 'OPERATOR', 'EDITOR'];

export default function AdminUsersPage() {
  const { token, user: me } = useAuth();
  const [users,     setUsers]     = useState<AdminUser[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error,     setError]     = useState('');

  useEffect(() => {
    if (!token) return;
    usersAdminApi.list(token).then(setUsers).finally(() => setLoading(false));
  }, [token]);

  async function handleRoleChange(id: string, role: string) {
    if (!token) return;
    const updated = await usersAdminApi.updateRole(id, role, token);
    setUsers((u) => u.map((x) => (x.id === updated.id ? { ...x, role: updated.role } : x)));
  }

  async function handleDelete(u: AdminUser) {
    if (u._count.bookings > 0) {
      setError(`Cannot delete "${u.fullName}" — they have ${u._count.bookings} booking(s). Delete their bookings first.`);
      return;
    }
    if (!confirm(`Permanently delete user "${u.fullName}" (${u.email})?\nThis cannot be undone.`)) return;
    if (!token) return;
    setDeletingId(u.id);
    setError('');
    try {
      await usersAdminApi.remove(u.id, token);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to delete user.');
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = users.filter(
    (u) =>
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-none bg-[#19284D] text-[#FF5B00] text-[10px] font-extrabold uppercase tracking-wider mb-1">
            User Management
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-[#19284D] tracking-tight">Registered Travelers &amp; Staff</h1>
          <p className="text-xs text-slate-500 mt-0.5">{users.length} total user accounts registered</p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email…"
          className="px-3.5 py-2.5 text-xs font-semibold border border-slate-300 rounded-none focus:outline-none focus:border-[#FF5B00] bg-white w-64"
        />
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-50 border border-red-300 rounded-none text-red-800 text-xs font-bold flex items-start gap-2">
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')} className="text-red-600 hover:text-red-800 font-bold">✕</button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
        </div>
      ) : (
        <div className="bg-white rounded-none shadow-xs border border-slate-200 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-[#19284D] text-white text-[10px] font-extrabold uppercase tracking-wider">
              <tr>
                <th className="text-left px-5 py-3">User Profile</th>
                <th className="text-left px-5 py-3">Contact Phone</th>
                <th className="text-left px-5 py-3">Bookings</th>
                <th className="text-left px-5 py-3">Role Level</th>
                <th className="text-left px-5 py-3">Registration Date</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
              {filtered.map((u) => {
                const isMe      = u.id === me?.id;
                const isAdmin   = u.role === 'ADMIN';
                const canDelete = !isMe && !isAdmin && u._count.bookings === 0;
                const busy      = deletingId === u.id;

                return (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#19284D]">{u.fullName}{isMe && <span className="ml-1 text-[10px] text-[#FF5B00] font-extrabold uppercase">(You)</span>}</p>
                      <p className="text-[11px] text-slate-400 font-normal">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{u.phone ?? '—'}</td>
                    <td className="px-5 py-3.5 text-slate-900 font-bold">{u._count.bookings}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        disabled={isMe}
                        className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded-none border border-slate-300 bg-slate-50 text-[#19284D] focus:outline-none focus:border-[#FF5B00] cursor-pointer disabled:cursor-default"
                      >
                        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400 text-[11px]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {canDelete ? (
                        <button
                          onClick={() => handleDelete(u)}
                          disabled={busy}
                          className="text-[10px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-none bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
                        >
                          {busy ? '…' : 'Delete'}
                        </button>
                      ) : !isMe && u._count.bookings > 0 ? (
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 bg-slate-100 text-slate-400 border border-slate-200">
                          Has Bookings
                        </span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400 font-normal">No users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
