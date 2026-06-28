'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface Props {
  packageId:   string;
  initialSaved?: boolean;
  className?:  string;
}

export default function WishlistButton({ packageId, initialSaved = false, className = '' }: Props) {
  const { token } = useAuth();
  const router    = useRouter();
  const [saved,   setSaved]   = useState(initialSaved);
  const [loading, setLoading] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault(); // don't follow parent <Link>
    e.stopPropagation();

    if (!token) {
      router.push('/login');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/wishlist/toggle`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify({ packageId }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setSaved(data.wishlisted);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      className={`transition-transform hover:scale-110 active:scale-95 disabled:opacity-50 ${className}`}
    >
      <span className={`text-xl ${saved ? 'text-red-500' : 'text-white drop-shadow'}`}>
        {saved ? '♥' : '♡'}
      </span>
    </button>
  );
}
