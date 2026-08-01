'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { contactAdminApi, type ContactMessage } from '@/lib/api';

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins  <  1)  return 'Just now';
  if (mins  < 60)  return `${mins}m ago`;
  if (hours < 24)  return `${hours}h ago`;
  if (days  <  7)  return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-NP', { day: 'numeric', month: 'short', year: 'numeric' });
}

const SUBJECT_BADGE: Record<string, string> = {
  'Booking Query':  'bg-blue-100  text-blue-700',
  'Custom Trek':    'bg-green-100 text-green-700',
  'General Info':   'bg-gray-100  text-gray-600',
};

export default function AdminContactPage() {
  const { token } = useAuth();
  const [messages,  setMessages]  = useState<ContactMessage[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [selected,  setSelected]  = useState<ContactMessage | null>(null);
  const [deleting,  setDeleting]  = useState<string | null>(null);

  const unread = messages.filter((m) => !m.isRead).length;

  useEffect(() => {
    if (!token) return;
    contactAdminApi.list(token)
      .then(setMessages)
      .catch(() => setError('Failed to load messages.'))
      .finally(() => setLoading(false));
  }, [token]);

  async function openMessage(msg: ContactMessage) {
    setSelected(msg);
    if (!msg.isRead && token) {
      try {
        await contactAdminApi.markRead(msg.id, token);
        setMessages((prev) => prev.map((m) => m.id === msg.id ? { ...m, isRead: true } : m));
      } catch { /* non-critical */ }
    }
  }

  async function handleDelete(id: string) {
    if (!token) return;
    setDeleting(id);
    try {
      await contactAdminApi.remove(id, token);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch {
      alert('Failed to delete message.');
    } finally {
      setDeleting(null);
    }
  }

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-none animate-spin" />
    </div>
  );

  if (error) return <p className="text-red-600 py-8">{error}</p>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Contact Messages</h1>
          <p className="text-sm text-gray-500 mt-1">
            {messages.length} total
            {unread > 0 && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-none text-xs font-semibold bg-red-100 text-red-700">
                {unread} unread
              </span>
            )}
          </p>
        </div>
      </div>

      {messages.length === 0 ? (
        <div className="bg-white rounded-none border border-gray-100 shadow-sm flex flex-col items-center justify-center py-20 text-gray-400">
          <span className="text-5xl mb-4">📭</span>
          <p className="font-semibold text-gray-500">No messages yet</p>
          <p className="text-sm mt-1">Messages sent via the contact form will appear here</p>
        </div>
      ) : (
        <div className="flex gap-5 min-h-[500px]">
          {/* Message list */}
          <div className="w-full lg:w-2/5 shrink-0 bg-white rounded-none border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="divide-y divide-gray-50 overflow-y-auto flex-1">
              {messages.map((msg) => (
                <button
                  key={msg.id}
                  onClick={() => openMessage(msg)}
                  className={`w-full text-left px-4 py-3.5 hover:bg-gray-50 transition-colors group ${selected?.id === msg.id ? 'bg-red-50' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        {!msg.isRead && (
                          <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                        )}
                        <p className={`text-sm truncate ${!msg.isRead ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                          {msg.name}
                        </p>
                      </div>
                      <p className="text-xs text-gray-500 truncate">{msg.email}</p>
                      <p className={`text-xs mt-1 truncate ${!msg.isRead ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>
                        {msg.subject}
                      </p>
                    </div>
                    <p className="text-xs text-gray-400 whitespace-nowrap shrink-0 pt-0.5">
                      {formatRelative(msg.createdAt)}
                    </p>
                  </div>
                  <p className="text-xs text-gray-400 mt-1.5 line-clamp-1">{msg.message}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Message detail */}
          <div className="flex-1 bg-white rounded-none border border-gray-100 shadow-sm overflow-hidden">
            {selected ? (
              <div className="h-full flex flex-col">
                {/* Detail header */}
                <div className="px-6 py-4 border-b border-gray-100 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-bold text-gray-900">{selected.name}</h2>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-none ${SUBJECT_BADGE[selected.subject] ?? 'bg-gray-100 text-gray-600'}`}>
                        {selected.subject}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-0.5">{selected.email}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{new Date(selected.createdAt).toLocaleString('en-NP')}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject)}`}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                    >
                      Reply via Email →
                    </a>
                    <button
                      onClick={() => handleDelete(selected.id)}
                      disabled={deleting === selected.id}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      {deleting === selected.id ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </div>

                {/* Message body */}
                <div className="px-6 py-5 flex-1 overflow-y-auto">
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-sm">{selected.message}</p>
                </div>

                {/* Footer nav */}
                <div className="px-6 py-3 border-t border-gray-50 flex items-center justify-between text-xs text-gray-400">
                  <span>Message ID: {selected.id}</span>
                  {selected.isRead
                    ? <span className="text-green-600">✓ Read</span>
                    : <span className="text-amber-500">● Unread</span>
                  }
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 py-20">
                <span className="text-5xl mb-4">📩</span>
                <p className="text-sm">Select a message to read</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
