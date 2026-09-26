'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BrandMark } from './brand/logo';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'yatra_install_dismissed_at';
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

function recentlyDismissed() {
  try {
    return Date.now() - Number(localStorage.getItem(DISMISS_KEY) ?? 0) < THIRTY_DAYS;
  } catch {
    return false;
  }
}

/**
 * Registers the service worker in production (and removes any worker left over
 * from development), then offers "Install app" — politely: on the home page
 * only, after the visitor has been around for a bit, and at most monthly.
 */
export default function PwaInstaller() {
  const pathname = usePathname();
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    } else {
      // A cached worker in development serves stale code; clear it out.
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      if ('caches' in window) caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
    }
  }, []);

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  useEffect(() => {
    if (!prompt || pathname !== '/' || recentlyDismissed()) return;
    // Don't stack on top of the cookie or pricing prompts.
    const timer = window.setTimeout(() => {
      if (document.documentElement.dataset.visitor !== 'unset') setVisible(true);
    }, 20_000);
    return () => window.clearTimeout(timer);
  }, [prompt, pathname]);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice.catch(() => null);
    setPrompt(null);
    setVisible(false);
  }

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  }

  if (!visible || pathname !== '/') return null;

  return (
    <aside aria-label="Install app" className="fixed bottom-4 right-4 z-40 flex w-[min(24rem,calc(100vw-2rem))] animate-fade-up items-center gap-4 border border-white/10 bg-navy-950 p-4 text-white shadow-lift">
      <BrandMark className="h-11 w-11 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-extrabold">Add Yatra Nepal to your home screen</p>
        <p className="text-xs text-white/60">Faster access and offline trip details.</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <button type="button" onClick={install} className="btn btn-primary !px-3 !py-2 !text-[10px]">Install</button>
        <button type="button" onClick={dismiss} className="text-[11px] font-semibold text-white/50 hover:text-white">Not now</button>
      </div>
    </aside>
  );
}
