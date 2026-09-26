'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

// One request for the signed-in traveller's saved ids, shared by every heart on the page.
let savedIds: { token: string; ids: Promise<Set<string>> } | null = null;

function loadSavedIds(token: string): Promise<Set<string>> {
  if (savedIds?.token !== token) {
    savedIds = {
      token,
      ids: fetch(`${API}/wishlist/ids`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
        .then((ids) => new Set(ids))
        .catch(() => new Set<string>()),
    };
  }
  return savedIds.ids;
}

interface Props {
  packageId: string;
  initialSaved?: boolean;
  className?: string;
  /** "light" = white chip over photos; "outline" = bordered button on light backgrounds. */
  variant?: 'light' | 'outline';
}

export default function WishlistButton({ packageId, initialSaved = false, className = '', variant = 'light' }: Props) {
  // Cards pass "absolute …" to float the heart over the photo; otherwise it sits in the
  // flow. Never combine both — whichever Tailwind emits last would silently win.
  const position = /(^|\s)(absolute|fixed|sticky)(\s|$)/.test(className) ? '' : 'relative';
  const { token } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    loadSavedIds(token).then((ids) => active && setSaved(ids.has(packageId)));
    return () => {
      active = false;
    };
  }, [token, packageId]);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault(); // cards are links
    e.stopPropagation();

    if (!token) {
      router.push(`/login?next=${encodeURIComponent(pathname ?? '/')}`);
      return;
    }

    setBusy(true);
    setSaved((s) => !s); // optimistic
    try {
      const res = await fetch(`${API}/wishlist/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ packageId }),
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { wishlisted: boolean };
      setSaved(data.wishlisted);
      const ids = await loadSavedIds(token);
      if (data.wishlisted) ids.add(packageId);
      else ids.delete(packageId);
    } catch {
      setSaved((s) => !s); // roll back
    } finally {
      setBusy(false);
    }
  }

  const look =
    variant === 'light'
      ? 'bg-white/90 text-navy-800 backdrop-blur hover:bg-white'
      : 'border border-sand-300 bg-white text-navy-800 hover:border-brand-500';

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      className={`${position} z-10 flex h-9 w-9 items-center justify-center transition-transform hover:scale-105 active:scale-95 ${look} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className={`h-[18px] w-[18px] transition-colors ${saved ? 'fill-brand-500 text-brand-500' : 'fill-transparent'}`}
        stroke="currentColor"
        strokeWidth={1.9}
        aria-hidden="true"
      >
        <path strokeLinejoin="round" d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8.2 3.4 4.5 7 4.5c2.1 0 3.6 1.1 5 2.9 1.4-1.8 2.9-2.9 5-2.9 3.6 0 5.5 3.7 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" />
      </svg>
    </button>
  );
}
