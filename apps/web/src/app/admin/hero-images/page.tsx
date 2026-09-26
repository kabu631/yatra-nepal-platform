'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useAuth } from '@/lib/auth-context';
import { heroApi, ApiError, type HeroImages } from '@/lib/api';
import { prepareImage } from '@/components/admin/image-manager';
import { AdminPageHeader, Alert, Badge, Icon, type ICONS } from '@/components/admin/ui';

type Slot = keyof HeroImages;
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const SLOTS: { slot: Slot; label: string; icon: keyof typeof ICONS; where: string }[] = [
  { slot: 'tours', label: 'Tours & treks', icon: 'tours', where: 'Joins the home page slideshow' },
  { slot: 'flights', label: 'Flights', icon: 'flights', where: 'Home page Flights tab and /flights' },
  { slot: 'hotels', label: 'Hotels', icon: 'hotels', where: 'Home page Hotels tab and /hotels' },
  { slot: 'buses', label: 'Buses', icon: 'buses', where: 'Home page Buses tab and /buses' },
];

type Status = { kind: 'idle' | 'working' | 'done' | 'error'; message?: string };

function SlotCard({ slot, label, icon, where, current, token, onChange }: (typeof SLOTS)[number] & {
  current: string | null | undefined;
  token: string | null;
  onChange: (url: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [preview, setPreview] = useState<string | null>(null);
  const [noDefault, setNoDefault] = useState(false);

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(picked.type)) {
      return setStatus({ kind: 'error', message: 'Use a JPG, PNG or WebP photo.' });
    }
    const local = URL.createObjectURL(picked);
    setPreview(local);
    setStatus({ kind: 'working' });
    try {
      // Big phone photos are resized in the browser first; the server makes the final JPEG.
      const file = await prepareImage(picked, 2560);
      if (file.size > 8 * 1024 * 1024) throw new Error('That photo is still over 8 MB — try a smaller one.');
      const { url } = await heroApi.upload(slot, file, token ?? '');
      onChange(url);
      setStatus({ kind: 'done', message: 'Live on the site now.' });
    } catch (err) {
      setStatus({ kind: 'error', message: err instanceof ApiError || err instanceof Error ? err.message : 'Upload failed' });
    } finally {
      URL.revokeObjectURL(local);
      setPreview(null);
    }
  }

  async function reset() {
    if (!confirm(`Go back to the built-in ${label.toLowerCase()} photo?`)) return;
    setStatus({ kind: 'working' });
    try {
      await heroApi.reset(slot, token ?? '');
      onChange(null);
      setStatus({ kind: 'done', message: 'Back to the built-in photo.' });
    } catch (err) {
      setStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Could not reset' });
    }
  }

  // No custom photo: preview the default bundled in public/hero, if the build has one.
  const src = preview ?? (current ? `${API_BASE}${current}` : noDefault ? null : `/hero/${slot}.jpg`);

  return (
    <div className="flex flex-col border border-sand-200 bg-white shadow-card">
      <div className="relative aspect-[16/10] overflow-hidden bg-navy-900">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            onError={() => !current && !preview && setNoDefault(true)}
            className={`h-full w-full object-cover ${status.kind === 'working' ? 'opacity-60' : ''}`}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-white/40">
            <Icon name={icon} className="h-8 w-8" />
            <span className="text-xs font-bold">Using built-in photography</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
          <p className="text-lg font-extrabold text-white">{label}</p>
          {current && status.kind !== 'working' && <Badge tone="success">Custom</Badge>}
          {!current && status.kind !== 'working' && <Badge>Default</Badge>}
        </div>
        {status.kind === 'working' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="h-9 w-9 animate-spin rounded-full border-4 border-white/30 border-t-white" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="text-xs text-navy-800/55">{where}</p>
        {status.kind === 'done' && <p className="text-xs font-bold text-emerald-700">✓ {status.message}</p>}
        {status.kind === 'error' && <p className="text-xs font-bold text-red-700">{status.message}</p>}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={upload} />
        <div className="mt-auto flex gap-2">
          <button type="button" onClick={() => input.current?.click()} disabled={status.kind === 'working'} className="btn btn-dark btn-sm flex-1">
            {status.kind === 'working' ? 'Working…' : current ? 'Replace photo' : 'Upload photo'}
          </button>
          {current && (
            <button type="button" onClick={reset} disabled={status.kind === 'working'} className="btn btn-light btn-sm" title="Use the built-in photo again">
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function HeroImagesPage() {
  const { token } = useAuth();
  const [current, setCurrent] = useState<Partial<HeroImages>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    heroApi
      .currentUncached()
      .then(setCurrent)
      .catch(() => setError('Could not read the current images.'));
  }, []);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Content"
        title="Hero images"
        description="The big photos behind the home page search and the Flights, Hotels and Buses pages. They sit under a dark overlay, so bright landscape shots work best."
      />
      {error && (
        <div className="mb-5">
          <Alert>{error}</Alert>
        </div>
      )}
      <div className="mb-6 border-l-2 border-brand-500 bg-white px-5 py-4 text-sm text-navy-800/70 shadow-card">
        <strong className="text-navy-800">Best results:</strong> wide landscape photos at least 1920 px across. Large files are resized and
        compressed automatically, and new photos appear on the site straight away.
      </div>
      <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-4">
        {SLOTS.map((s) => (
          <SlotCard key={s.slot} {...s} token={token} current={current[s.slot]} onChange={(url) => setCurrent((c) => ({ ...c, [s.slot]: url }))} />
        ))}
      </div>
    </div>
  );
}
