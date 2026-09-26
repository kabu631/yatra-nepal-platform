'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { contactAdminApi } from '@/lib/api';
import { BrandMark } from '@/components/brand/logo';
import { Icon, Spinner, type ICONS } from './ui';

interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  /** Extra path prefixes that belong to this item (e.g. itinerary editor → Tours). */
  also?: string[];
}

const NAV: { label: string; items: NavItem[] }[] = [
  {
    label: 'Overview',
    items: [
      { href: '/admin', label: 'Dashboard', icon: 'dashboard' },
      { href: '/admin/analytics', label: 'Analytics', icon: 'analytics' },
    ],
  },
  {
    label: 'Sales',
    items: [
      { href: '/admin/bookings', label: 'Bookings', icon: 'bookings' },
      { href: '/admin/promos', label: 'Promo codes', icon: 'promos' },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { href: '/admin/tours', label: 'Tours & treks', icon: 'tours', also: ['/admin/itinerary'] },
      { href: '/admin/flights', label: 'Flights', icon: 'flights' },
      { href: '/admin/hotels', label: 'Hotels', icon: 'hotels' },
      { href: '/admin/buses', label: 'Bus routes', icon: 'buses' },
      { href: '/admin/products', label: 'All products', icon: 'products' },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/hero-images', label: 'Hero images', icon: 'hero' },
      { href: '/admin/blog', label: 'Journal', icon: 'blog' },
      { href: '/admin/cms', label: 'Pages', icon: 'pages' },
    ],
  },
  {
    label: 'People',
    items: [
      { href: '/admin/contact', label: 'Messages', icon: 'messages' },
      { href: '/admin/reviews', label: 'Reviews', icon: 'reviews' },
      { href: '/admin/suppliers', label: 'Suppliers', icon: 'suppliers' },
      { href: '/admin/users', label: 'Users', icon: 'users' },
    ],
  },
];

const ALL_ITEMS = NAV.flatMap((g) => g.items);
const COLLAPSE_KEY = 'yatra_admin_nav_collapsed';

/** The nav item that owns this path: the longest matching prefix wins. */
function activeItem(pathname: string): NavItem | undefined {
  let best: NavItem | undefined;
  let bestLen = -1;
  for (const item of ALL_ITEMS) {
    for (const prefix of [item.href, ...(item.also ?? [])]) {
      const hit = prefix === '/admin' ? pathname === '/admin' : pathname === prefix || pathname.startsWith(`${prefix}/`);
      if (hit && prefix.length > bestLen) {
        best = item;
        bestLen = prefix.length;
      }
    }
  }
  return best;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const { user, token, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.role === 'ADMIN';
  const current = useMemo(() => activeItem(pathname), [pathname]);

  // Signed-out visitors go to login and come back; signed-in non-admins go home.
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (!isAdmin) router.replace('/');
  }, [loading, user, isAdmin, router, pathname]);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    } catch {
      /* storage unavailable — keep the default */
    }
  }, []);

  useEffect(() => {
    if (!token || !isAdmin) return;
    const load = () => contactAdminApi.unreadCount(token).then(setUnread).catch(() => undefined);
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [token, isAdmin]);

  // Close the mobile drawer and the account menu whenever the page changes.
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  function toggleCollapsed() {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !c;
    });
  }

  if (loading || !user || !isAdmin) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-navy-950">
        <BrandMark className="h-12 w-12" />
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  const nav = (compact: boolean) => (
    <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-5 no-scrollbar">
      {NAV.map((group) => (
        <div key={group.label}>
          <p
            className={`mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/35 ${compact ? 'sr-only' : ''}`}
          >
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = current?.href === item.href;
              const badge = item.href === '/admin/contact' ? unread : 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    title={compact ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative flex items-center gap-3 py-2.5 text-[13px] font-bold transition-colors ${
                      compact ? 'justify-center px-0' : 'px-3'
                    } ${active ? 'bg-white/[0.08] text-white' : 'text-white/60 hover:bg-white/[0.04] hover:text-white'}`}
                  >
                    <span
                      className={`absolute inset-y-1.5 left-0 w-[3px] bg-brand-500 transition-opacity ${active ? 'opacity-100' : 'opacity-0'}`}
                      aria-hidden="true"
                    />
                    <Icon name={item.icon} className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-brand-400' : ''}`} />
                    {!compact && <span className="truncate">{item.label}</span>}
                    {badge > 0 && (
                      <span
                        className={`flex h-5 min-w-5 items-center justify-center bg-brand-500 px-1 text-[10px] font-extrabold text-white ${
                          compact ? 'absolute right-2 top-1' : 'ml-auto'
                        }`}
                      >
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (compact: boolean) => (
    <Link href="/admin" className={`flex items-center gap-3 ${compact ? 'justify-center' : ''}`} aria-label="Admin dashboard">
      <BrandMark className="h-9 w-9 shrink-0" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[1.15rem] font-extrabold tracking-tight text-white">
            Yatra<span className="text-brand-500">Nepal</span>
          </span>
          <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.3em] text-white/45">Back office</span>
        </span>
      )}
    </Link>
  );

  return (
    <div className="flex min-h-dvh bg-sand-50">
      {/* ── Desktop sidebar ── */}
      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col bg-navy-900 transition-[width] duration-300 lg:flex ${
          collapsed ? 'w-[4.75rem]' : 'w-64'
        }`}
      >
        <div className={`flex h-16 items-center border-b border-white/[0.07] ${collapsed ? 'justify-center px-2' : 'px-5'}`}>
          {brand(collapsed)}
        </div>
        {nav(collapsed)}
        <div className="border-t border-white/[0.07] p-3">
          <button
            type="button"
            onClick={toggleCollapsed}
            className={`flex w-full items-center gap-3 py-2 text-xs font-bold text-white/45 transition-colors hover:text-white ${
              collapsed ? 'justify-center' : 'px-3'
            }`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon name="collapse" className={`h-4 w-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
            {!collapsed && 'Collapse'}
          </button>
        </div>
      </aside>

      {/* ── Mobile drawer ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm animate-fade-in"
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-navy-900 shadow-lift animate-[drawer-in-left_0.4s_var(--ease-out-expo)_both]">
            <div className="flex h-16 items-center justify-between border-b border-white/[0.07] px-5">
              {brand(false)}
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center text-white/60 hover:text-white"
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path d="M5 5l10 10M15 5L5 15" />
                </svg>
              </button>
            </div>
            {nav(false)}
          </aside>
        </div>
      )}

      {/* ── Content column ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-sand-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="-ml-1 flex h-10 w-10 items-center justify-center text-navy-800 lg:hidden"
          >
            <Icon name="menu" className="h-6 w-6" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="hidden text-[10px] font-extrabold uppercase tracking-[0.2em] text-navy-800/40 sm:block">Admin</p>
            <p className="truncate text-sm font-extrabold text-navy-800">{current?.label ?? 'Admin'}</p>
          </div>

          <Link
            href="/"
            target="_blank"
            className="hidden items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-navy-800/60 transition-colors hover:text-brand-500 sm:flex"
          >
            View site
            <Icon name="external" className="h-4 w-4" />
          </Link>

          <Link
            href="/admin/contact"
            className="relative flex h-10 w-10 items-center justify-center text-navy-800/60 transition-colors hover:text-navy-800"
            aria-label={unread ? `${unread} unread messages` : 'Messages'}
          >
            <Icon name="messages" className="h-5 w-5" />
            {unread > 0 && <span className="absolute right-2 top-2 h-2 w-2 bg-brand-500 ring-2 ring-white" aria-hidden="true" />}
          </Link>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 py-1 pl-1 pr-2 transition-colors hover:bg-sand-100"
            >
              <span className="flex h-8 w-8 items-center justify-center bg-navy-800 text-xs font-extrabold text-white">
                {initials(user.fullName) || 'A'}
              </span>
              <span className="hidden max-w-[10rem] truncate text-xs font-bold text-navy-800 md:block">{user.fullName}</span>
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 top-full mt-2 w-60 border border-sand-200 bg-white py-2 shadow-lift animate-fade-in">
                <div className="border-b border-sand-200 px-4 pb-3 pt-1">
                  <p className="truncate text-sm font-extrabold text-navy-800">{user.fullName}</p>
                  <p className="truncate text-xs text-navy-800/50">{user.email}</p>
                </div>
                <Link role="menuitem" href="/" className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-navy-800 hover:bg-sand-50">
                  <Icon name="external" className="h-4 w-4 text-navy-800/50" /> Open the website
                </Link>
                <button
                  role="menuitem"
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  <Icon name="logout" className="h-4 w-4" /> Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <main id="main" className="flex-1">
          <div className="mx-auto w-full max-w-[90rem] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">{children}</div>
        </main>
      </div>
    </div>
  );
}
