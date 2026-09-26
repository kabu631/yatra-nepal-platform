'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/lib/auth-context';

const TABS = [
  { href: '/bookings', label: 'My bookings' },
  { href: '/wishlist', label: 'Wishlist' },
  { href: '/loyalty', label: 'Loyalty' },
];

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  /** Pages like a single booking hide the tab bar. */
  tabs?: boolean;
  actions?: ReactNode;
}

/**
 * Frame for signed-in pages: redirects guests to sign in (and back again),
 * shows a skeleton while the session loads, then the page.
 */
export default function AccountShell({ title, subtitle, children, tabs = true, actions }: Props) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? '/';

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`);
    }
  }, [loading, user, router]);

  return (
    <div className="bg-sand-50">
      <div className="relative overflow-hidden bg-navy-900 text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rotate-45 border border-white/5" />
        <div className="container-x relative pb-0 pt-10 lg:pt-14">
          <div className="flex flex-col gap-4 pb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow !text-brand-400">{user ? `Namaste, ${user.fullName.split(' ')[0]}` : 'Your account'}</p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
              {subtitle && <p className="mt-2 text-sm text-white/65">{subtitle}</p>}
            </div>
            {actions}
          </div>
          {tabs && (
            <nav aria-label="Account" className="no-scrollbar -mb-px flex gap-6 overflow-x-auto text-[11px] font-extrabold uppercase tracking-[0.14em]">
              {TABS.map((t) => {
                const active = pathname === t.href || pathname.startsWith(`${t.href}/`);
                return (
                  <Link
                    key={t.href}
                    href={t.href}
                    aria-current={active ? 'page' : undefined}
                    className={`whitespace-nowrap border-b-2 pb-4 transition-colors ${active ? 'border-brand-500 text-white' : 'border-transparent text-white/55 hover:text-white'}`}
                  >
                    {t.label}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>
      <div className="container-x py-10 lg:py-14">
        {loading || !user ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-24 skeleton" />)}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
