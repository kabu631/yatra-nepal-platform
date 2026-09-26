'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { usersAdminApi, type AdminUser, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { AdminPageHeader, Alert, Badge, EmptyState, Icon, LoadingBlock, type BadgeTone } from '@/components/admin/ui';

const ROLES = [
  { value: 'CUSTOMER', label: 'Traveller' },
  { value: 'EDITOR', label: 'Editor' },
  { value: 'OPERATOR', label: 'Operator' },
  { value: 'ADMIN', label: 'Admin' },
];

const ROLE_TONE: Record<string, BadgeTone> = { ADMIN: 'brand', OPERATOR: 'info', EDITOR: 'info', CUSTOMER: 'neutral' };

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
}

export default function AdminUsersPage() {
  const { token, user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    usersAdminApi
      .list(token)
      .then(setUsers)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load users.'))
      .finally(() => setLoading(false));
  }, [token]);

  async function changeRole(u: AdminUser, next: string) {
    if (!token || next === u.role) return;
    const risky = next === 'ADMIN' || u.role === 'ADMIN';
    if (risky && !confirm(next === 'ADMIN' ? `Give ${u.fullName} full admin access?` : `Remove admin access from ${u.fullName}?`)) return;
    setBusyId(u.id);
    setError('');
    try {
      const updated = await usersAdminApi.updateRole(u.id, next, token);
      setUsers((list) => list.map((x) => (x.id === updated.id ? { ...x, role: updated.role } : x)));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not change that role.');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(u: AdminUser) {
    if (!token || !confirm(`Permanently delete ${u.fullName} (${u.email})?\nThis can’t be undone.`)) return;
    setBusyId(u.id);
    setError('');
    try {
      await usersAdminApi.remove(u.id, token);
      setUsers((list) => list.filter((x) => x.id !== u.id));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not delete that user.');
    } finally {
      setBusyId(null);
    }
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) => (role === 'ALL' || u.role === role) && (!q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)),
    );
  }, [users, search, role]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="People"
        title="Users"
        description={`${users.length} account${users.length === 1 ? '' : 's'} · travellers and team members.`}
        actions={
          <>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="field py-2.5 sm:w-40" aria-label="Filter by role">
              <option value="ALL">All roles</option>
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <label className="relative block w-full sm:w-64">
              <span className="sr-only">Search users</span>
              <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/40" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email…" className="field py-2.5 pl-10" />
            </label>
          </>
        }
      />

      {error && (
        <div className="mb-5">
          <Alert>{error}</Alert>
        </div>
      )}

      {loading ? (
        <LoadingBlock label="Loading users" />
      ) : visible.length === 0 ? (
        <div className="border border-sand-200 bg-white shadow-card">
          <EmptyState icon={<Icon name="users" className="h-7 w-7" />} title="No users match" body="Try a different name, email or role." />
        </div>
      ) : (
        <div className="overflow-x-auto border border-sand-200 bg-white shadow-card">
          <table className="w-full min-w-[46rem] text-sm">
            <thead>
              <tr className="border-b border-sand-200 text-left text-[10px] font-extrabold uppercase tracking-[0.14em] text-navy-800/45">
                <th className="px-5 py-3">Person</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3 text-center">Bookings</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {visible.map((u) => {
                const isMe = u.id === me?.id;
                const canDelete = !isMe && u.role !== 'ADMIN' && u._count.bookings === 0;
                return (
                  <tr key={u.id} className="transition-colors hover:bg-sand-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center text-xs font-extrabold ${u.role === 'ADMIN' ? 'bg-brand-500 text-white' : 'bg-navy-800 text-white'}`}>
                          {initials(u.fullName)}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 font-bold text-navy-800">
                            <span className="truncate">{u.fullName}</span>
                            {isMe && <Badge tone="brand">You</Badge>}
                          </span>
                          <a href={`mailto:${u.email}`} className="block truncate text-xs text-navy-800/50 hover:text-brand-600">
                            {u.email}
                          </a>
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-navy-800/60">{u.phone ?? '—'}</td>
                    <td className="px-4 py-3.5 text-center font-bold tabular-nums text-navy-800">{u._count.bookings}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-navy-800/60">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3.5">
                      {isMe ? (
                        <Badge tone={ROLE_TONE[u.role] ?? 'neutral'}>{ROLES.find((r) => r.value === u.role)?.label ?? u.role}</Badge>
                      ) : (
                        <select
                          value={u.role}
                          disabled={busyId === u.id}
                          onChange={(e) => changeRole(u, e.target.value)}
                          aria-label={`Role for ${u.fullName}`}
                          className="border border-sand-300 bg-white px-2.5 py-1.5 text-xs font-bold text-navy-800 focus:border-brand-500 focus:outline-none"
                        >
                          {ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => remove(u)}
                          disabled={busyId === u.id}
                          className="btn btn-sm border border-red-200 bg-red-50 !px-3 !py-2 text-red-700 hover:bg-red-100"
                        >
                          Delete
                        </button>
                      ) : (
                        !isMe &&
                        u._count.bookings > 0 && <span className="text-[11px] font-semibold text-navy-800/40">Has bookings</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
