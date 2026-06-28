'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { contactAdminApi } from '@/lib/api';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { href: '/admin',            label: 'Dashboard',  icon: '📊' },
      { href: '/admin/analytics',  label: 'Analytics',  icon: '📈' },
    ],
  },
  {
    label: 'Bookings',
    items: [
      { href: '/admin/bookings', label: 'All Bookings', icon: '🗓' },
      { href: '/admin/promos',   label: 'Promo Codes',  icon: '🎟' },
    ],
  },
  {
    label: 'Services',
    items: [
      { href: '/admin/tours',    label: 'Tours & Treks', icon: '🏔' },
      { href: '/admin/flights',  label: 'Flights',       icon: '✈️' },
      { href: '/admin/hotels',   label: 'Hotels',        icon: '🏨' },
      { href: '/admin/buses',    label: 'Bus Routes',    icon: '🚍' },
      { href: '/admin/products', label: 'All Products',  icon: '📦' },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/hero-images', label: 'Hero Images', icon: '🖼' },
      { href: '/admin/blog',        label: 'Blog',        icon: '✍️' },
      { href: '/admin/cms',         label: 'Pages',       icon: '📄' },
    ],
  },
  {
    label: 'Platform',
    items: [
      { href: '/admin/contact',   label: 'Messages',  icon: '📩' },
      { href: '/admin/reviews',   label: 'Reviews',   icon: '⭐' },
      { href: '/admin/suppliers', label: 'Suppliers', icon: '🏢' },
      { href: '/admin/users',     label: 'Users',     icon: '👥' },
    ],
  },
];

const NAV_FLAT = NAV_GROUPS.flatMap((g) => g.items);

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, token, loading } = useAuth();
  const router   = useRouter();
  const pathname = usePathname();
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.push('/');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!token) return;
    const load = () => {
      contactAdminApi.unreadCount(token)
        .then(setUnreadMessages)
        .catch(() => { /* non-critical */ });
    };
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [token]);

  if (loading || !user || user.role !== 'ADMIN') {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
      </div>
    );
  }

  const navItem = (href: string, label: string, icon: string) => {
    const active = pathname === href || (href !== '/admin' && pathname.startsWith(href));
    const badge  = href === '/admin/contact' && unreadMessages > 0 ? unreadMessages : 0;
    return (
      <Link
        key={href}
        href={href}
        className={`relative flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
          active ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
        }`}
      >
        <span>{icon}</span>
        <span>{label}</span>
        {badge > 0 && (
          <span className="ml-auto text-[10px] font-bold bg-red-500 text-white rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    /* Stack vertically on mobile, side-by-side on md+ */
    <div className="flex flex-col md:flex-row min-h-screen">

      {/* ── Mobile horizontal nav (in document flow — does NOT overlap content) ── */}
      <div className="md:hidden bg-gray-900 shrink-0 overflow-x-auto">
        <div className="flex gap-1 px-3 py-2 min-w-max">
          {NAV_FLAT.map(({ href, label, icon }) => {
            const active = pathname === href || (href !== '/admin' && pathname.startsWith(href));
            const badge  = href === '/admin/contact' && unreadMessages > 0 ? unreadMessages : 0;
            return (
              <Link
                key={href}
                href={href}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors ${
                  active ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                }`}
              >
                <span>{icon}</span>
                <span>{label}</span>
                {badge > 0 && (
                  <span className="absolute -top-1 -right-1 text-[9px] font-bold bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center">
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── Desktop sidebar ── */}
      <aside className="hidden md:flex w-56 shrink-0 bg-gray-900 text-gray-300 flex-col">
        <div className="px-4 py-5 border-b border-gray-700">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Admin panel</p>
          <p className="text-sm font-medium text-white mt-0.5 truncate">{user.fullName}</p>
        </div>
        <nav className="p-3 space-y-5 flex-1 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 px-2 mb-1.5">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map(({ href, label, icon }) => navItem(href, label, icon))}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 bg-gray-50 overflow-auto min-h-0">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 md:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
