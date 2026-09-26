'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { contactAdminApi, type ContactMessage } from '@/lib/api';
import { AdminPageHeader, Alert, Badge, Drawer, EmptyState, Icon, LoadingBlock } from '@/components/admin/ui';

function relative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function MessageBody({ m, onDelete, deleting }: { m: ContactMessage; onDelete: () => void; deleting: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand-200 px-6 py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-extrabold text-navy-800">{m.name}</h2>
            <Badge tone="info">{m.subject}</Badge>
          </div>
          <a href={`mailto:${m.email}`} className="text-sm font-semibold text-brand-600 hover:underline">
            {m.email}
          </a>
          <p className="mt-0.5 text-xs text-navy-800/45">
            {new Date(m.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
        </div>
        <div className="flex gap-2">
          <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="btn btn-primary btn-sm">
            Reply by email
          </a>
          <button type="button" onClick={onDelete} disabled={deleting} className="btn btn-light btn-sm">
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
      <p className="flex-1 whitespace-pre-wrap px-6 py-6 text-[15px] leading-relaxed text-navy-800/80">{m.message}</p>
    </div>
  );
}

export default function AdminContactPage() {
  const { token } = useAuth();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [isWide, setIsWide] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsWide(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!token) return;
    contactAdminApi
      .list(token)
      .then(setMessages)
      .catch(() => setError('Could not load messages.'))
      .finally(() => setLoading(false));
  }, [token]);

  const unread = messages.filter((m) => !m.isRead).length;
  const visible = useMemo(() => (filter === 'unread' ? messages.filter((m) => !m.isRead) : messages), [messages, filter]);
  const selected = messages.find((m) => m.id === selectedId) ?? null;

  async function open(m: ContactMessage) {
    setSelectedId(m.id);
    if (!m.isRead && token) {
      try {
        await contactAdminApi.markRead(m.id, token);
        setMessages((list) => list.map((x) => (x.id === m.id ? { ...x, isRead: true } : x)));
      } catch {
        /* non-critical */
      }
    }
  }

  async function remove(id: string) {
    if (!token || !confirm('Delete this message?')) return;
    setDeleting(id);
    try {
      await contactAdminApi.remove(id, token);
      setMessages((list) => list.filter((m) => m.id !== id));
      if (selectedId === id) setSelectedId(null);
    } catch {
      setError('Could not delete that message.');
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="People"
        title="Messages"
        description="Enquiries from the contact form. Opening a message marks it as read."
        actions={
          <div className="flex border border-sand-300 bg-white p-0.5" role="tablist" aria-label="Filter messages">
            {(['all', 'unread'] as const).map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] ${filter === f ? 'bg-navy-800 text-white' : 'text-navy-800/55 hover:text-navy-800'}`}
              >
                {f === 'all' ? `All ${messages.length}` : `Unread ${unread}`}
              </button>
            ))}
          </div>
        }
      />

      {error && (
        <div className="mb-5">
          <Alert>{error}</Alert>
        </div>
      )}

      {loading ? (
        <LoadingBlock label="Loading messages" />
      ) : visible.length === 0 ? (
        <div className="border border-sand-200 bg-white shadow-card">
          <EmptyState
            icon={<Icon name="messages" className="h-7 w-7" />}
            title={messages.length ? 'No unread messages' : 'No messages yet'}
            body="Messages sent through the contact page appear here."
          />
        </div>
      ) : (
        <div className="grid min-h-[34rem] border border-sand-200 bg-white shadow-card lg:grid-cols-[22rem_minmax(0,1fr)]">
          <ul className="divide-y divide-sand-100 border-sand-200 lg:max-h-[70vh] lg:overflow-y-auto lg:border-r">
            {visible.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => open(m)}
                  className={`relative block w-full px-5 py-4 text-left transition-colors hover:bg-sand-50 ${selectedId === m.id ? 'bg-sand-100' : ''}`}
                >
                  {selectedId === m.id && <span className="absolute inset-y-0 left-0 w-[3px] bg-brand-500" aria-hidden="true" />}
                  <div className="flex items-start justify-between gap-3">
                    <p className={`flex items-center gap-2 truncate text-sm ${m.isRead ? 'font-semibold text-navy-800/80' : 'font-extrabold text-navy-800'}`}>
                      {!m.isRead && <span className="h-2 w-2 shrink-0 bg-brand-500" aria-label="Unread" />}
                      {m.name}
                    </p>
                    <span className="shrink-0 text-[11px] font-semibold text-navy-800/40">{relative(m.createdAt)}</span>
                  </div>
                  <p className={`mt-0.5 truncate text-xs ${m.isRead ? 'text-navy-800/50' : 'font-bold text-navy-800/80'}`}>{m.subject}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-navy-800/45">{m.message}</p>
                </button>
              </li>
            ))}
          </ul>
          <div className="hidden lg:block">
            {selected ? (
              <MessageBody m={selected} onDelete={() => remove(selected.id)} deleting={deleting === selected.id} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-navy-800/40">
                <Icon name="messages" className="h-8 w-8" />
                Choose a message to read it
              </div>
            )}
          </div>
        </div>
      )}

      {/* Phones and tablets read messages in a sheet. */}
      <Drawer open={!isWide && !!selected} onClose={() => setSelectedId(null)} title={selected?.subject ?? ''} width="max-w-xl">
        {selected && (
          <div className="-mx-5 -my-6 sm:-mx-7">
            <MessageBody m={selected} onDelete={() => remove(selected.id)} deleting={deleting === selected.id} />
          </div>
        )}
      </Drawer>
    </div>
  );
}
