'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { contactAdminApi } from '@/lib/api';

interface NavItem {
  href: string;
  label: string;
  icon: (props: { className?: string }) => JSX.Element;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Overview',
    items: [
      {
        href: '/admin',
        label: 'Dashboard',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
          </svg>
        ),
      },
      {
        href: '/admin/analytics',
        label: 'Analytics',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 012-2h2a2 2 0 012 2v6a2 2 0 01-2 2h-2a2 2 0 01-2-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        ),
      },
    ],
  },
  {
    label: 'Bookings',
    items: [
      {
        href: '/admin/bookings',
        label: 'All Bookings',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        ),
      },
      {
        href: '/admin/promos',
        label: 'Promo Codes',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
          </svg>
        ),
      },
    ],
  },
  {
    label: 'Services',
    items: [
      {
        href: '/admin/tours',
        label: 'Tours & Treks',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        ),
      },
      {
        href: '/admin/flights',
        label: 'Flights',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        ),
      },
      {
        href: '/admin/hotels',
        label: 'Hotels',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        ),
      },
      {
        href: '/admin/buses',
        label: 'Bus Routes',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h8m-8 4h8m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        ),
      },
      {
        href: '/admin/products',
        label: 'All Products',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        ),
      },
    ],
  },
  {
    label: 'Content',
    items: [
      {
        href: '/admin/hero-images',
        label: 'Hero Images',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        ),
      },
      {
        href: '/admin/blog',
        label: 'Blog',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        ),
      },
      {
        href: '/admin/cms',
        label: 'Pages',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        ),
      },
    ],
  },
  {
    label: 'Platform',
    items: [
      {
        href: '/admin/contact',
        label: 'Messages',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        ),
      },
      {
        href: '/admin/reviews',
        label: 'Reviews',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
        ),
      },
      {
        href: '/admin/suppliers',
        label: 'Suppliers',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        ),
      },
      {
        href: '/admin/users',
        label: 'Users',
        icon: ({ className = 'w-4 h-4' }) => (
          <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        ),
      },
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
        <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
      </div>
    );
  }

  const renderNavItem = (item: NavItem) => {
    const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
    const badge  = item.href === '/admin/contact' && unreadMessages > 0 ? unreadMessages : 0;
    const IconComp = item.icon;

    return (
      <Link
        key={item.href}
        href={item.href}
        className={`relative flex items-center gap-3 px-4 py-2.5 rounded-none text-base font-bold transition-all whitespace-nowrap ${
          active
            ? 'bg-[#FF5B00] text-white shadow-xs'
            : 'text-slate-300 hover:bg-[#14203E] hover:text-white'
        }`}
      >
        <IconComp className={`w-5 h-5 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
        <span>{item.label}</span>
        {badge > 0 && (
          <span className="ml-auto text-xs font-extrabold bg-[#FF5B00] text-white rounded-none min-w-[20px] h-[20px] flex items-center justify-center px-1 border border-white/20">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-[#F5F7FA]">

      {/* ── Mobile horizontal nav (in document flow — sharp 90° geometry) ── */}
      <div className="md:hidden bg-[#19284D] shrink-0 overflow-x-auto border-b border-slate-800">
        <div className="flex gap-1.5 px-3 py-2.5 min-w-max">
          {NAV_FLAT.map((item) => {
            const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
            const badge  = item.href === '/admin/contact' && unreadMessages > 0 ? unreadMessages : 0;
            const IconComp = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-2 px-3.5 py-2 rounded-none text-xs font-bold shrink-0 transition-colors ${
                  active ? 'bg-[#FF5B00] text-white' : 'text-slate-300 hover:bg-[#14203E] hover:text-white'
                }`}
              >
                <IconComp className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {badge > 0 && (
                  <span className="ml-1 text-[10px] font-extrabold bg-[#FF5B00] text-white rounded-none px-1.5 py-0.5">
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── Desktop sidebar — TripTurbo Navy & Sunset Orange ── */}
      <aside className="hidden md:flex w-64 shrink-0 bg-[#19284D] text-slate-300 flex-col border-r border-slate-800/80 shadow-md">
        <div className="px-4 py-4.5 border-b border-slate-800/80 bg-[#14203E] flex items-center gap-3">
          <div className="w-9 h-9 bg-[#FF5B00] text-white flex items-center justify-center font-extrabold text-base rounded-none shrink-0 shadow-xs">
            YN
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-extrabold uppercase tracking-wider text-[#FF5B00]">Admin Control</p>
            <p className="text-base font-extrabold text-white truncate">{user.fullName}</p>
          </div>
        </div>
        <nav className="p-3.5 space-y-5 flex-1 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="text-sm font-extrabold uppercase tracking-widest text-slate-400 px-4 mb-2">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map(renderNavItem)}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 bg-[#F5F7FA] overflow-auto min-h-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}

