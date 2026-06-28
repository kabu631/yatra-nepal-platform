'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { usersAdminApi, type AdminUser, ApiError } from '@/lib/api';

const ROLES = ['CUSTOMER', 'ADMIN', 'OPERATOR', 'EDITOR'];

const ROLE_COLORS: Record<string, string> = {
  ADMIN:    'bg-red-100 text-red-700',
  OPERATOR: 'bg-purple-100 text-purple-700',
  EDITOR:   'bg-blue-100 text-blue-700',
  CUSTOMER: 'bg-gray-100 text-gray-600',
};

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
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500 mt-1">{users.length} registered users</p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email…"
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 w-64"
        />
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-start gap-2">
          <span className="mt-0.5">⚠</span>
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')} className="text-red-400 hover:text-red-600">✕</button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading…</div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">User</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Phone</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Bookings</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Role</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Joined</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((u) => {
                const isMe      = u.id === me?.id;
                const isAdmin   = u.role === 'ADMIN';
                const canDelete = !isMe && !isAdmin && u._count.bookings === 0;
                const busy      = deletingId === u.id;

                return (
                  <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-gray-900">{u.fullName}{isMe && <span className="ml-1 text-xs text-gray-400">(you)</span>}</p>
                      <p className="text-xs text-gray-400">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500">{u.phone ?? '—'}</td>
                    <td className="px-5 py-3.5 text-gray-500">{u._count.bookings}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        disabled={isMe}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-red-500 ${ROLE_COLORS[u.role] ?? 'bg-gray-100 text-gray-600'} disabled:cursor-default`}
                      >
                        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 text-xs">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {canDelete ? (
                        <button
                          onClick={() => handleDelete(u)}
                          disabled={busy}
                          title="Delete user"
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 disabled:opacity-50 transition-colors"
                        >
                          {busy ? '…' : 'Delete'}
                        </button>
                      ) : !isMe && u._count.bookings > 0 ? (
                        <button
                          onClick={() => handleDelete(u)}
                          title="Has bookings — click to see why"
                          className="text-xs px-3 py-1.5 rounded-lg bg-gray-100 text-gray-400 cursor-not-allowed"
                        >
                          Has bookings
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-gray-400">No users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
