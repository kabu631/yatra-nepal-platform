'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { CATEGORIES, EXPERIENCE_CATEGORIES } from '@/lib/categories';
import Logo from './brand/logo';
import NationalityBadge from './nationality-badge';

/** Routes that open with a dark full-bleed photo: the header floats over them until scroll. */
const OVERLAY_ROUTES = ['/catalog', '/flights', '/hotels', '/buses', '/blog', '/about', '/contact', '/faq', '/gallery', '/privacy', '/terms', '/refund-policy', '/cookie-policy'];

const NAV = [
  { href: '/flights', label: 'Flights' },
  { href: '/hotels', label: 'Hotels' },
  { href: '/buses', label: 'Buses' },
  { href: '/blog', label: 'Journal' },
  { href: '/about', label: 'About' },
];

function isOverlayRoute(pathname: string) {
  return pathname === '/' || OVERLAY_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg className={`h-3 w-3 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path d="M2.5 4.5L6 8l3.5-3.5" />
    </svg>
  );
}

export default function Header() {
  const pathname = usePathname() ?? '/';
  const { user, logout, loading } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menu, setMenu] = useState<'experiences' | 'account' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const overlay = isOverlayRoute(pathname);
  const solid = !overlay || scrolled || mobileOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus on navigation.
  useEffect(() => {
    setMobileOpen(false);
    setMenu(null);
  }, [pathname]);

  // Lock page scroll behind the mobile menu; Escape closes any menu.
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(null);
        setMobileOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, []);

  const linkTone = solid ? 'text-navy-800 hover:text-brand-500' : 'text-white/90 hover:text-white';
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isStaff = user?.role === 'ADMIN' || user?.role === 'EDITOR';

  return (
    <header className={`${overlay ? 'fixed' : 'sticky'} inset-x-0 top-0 z-50`}>
      {/* Utility bar — desktop only, folds away once you scroll */}
      <div
        className={`hidden overflow-hidden transition-[max-height,background-color] duration-500 lg:block ${
          scrolled ? 'max-h-0' : 'max-h-9'
        } ${solid ? 'bg-navy-900 text-white/70' : 'border-b border-white/10 bg-transparent text-white/70'}`}
      >
        <div className="container-x flex h-9 items-center justify-between text-[11px] font-medium">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 bg-brand-500" aria-hidden="true" />
              Verified local operators across Nepal
            </span>
            <span className="text-white/50">Support every day, 6 AM – 10 PM NPT</span>
          </div>
          <NationalityBadge tone="light" />
        </div>
      </div>

      {/* Main bar */}
      <div
        className={`transition-[background-color,box-shadow,border-color] duration-500 ${
          solid
            ? 'border-b border-sand-200 bg-white/95 shadow-[0_8px_30px_-18px_rgba(10,18,38,0.35)] backdrop-blur-xl'
            : 'border-b border-transparent bg-gradient-to-b from-navy-950/50 to-transparent'
        }`}
      >
        <div className="container-x flex h-16 items-center justify-between gap-6 lg:h-[4.5rem]" ref={menuRef}>
          <Logo tone={solid ? 'dark' : 'light'} />

          {/* Desktop navigation */}
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            <div className="relative" onMouseEnter={() => setMenu('experiences')} onMouseLeave={() => setMenu(null)}>
              <button
                type="button"
                aria-expanded={menu === 'experiences'}
                aria-haspopup="true"
                onClick={() => setMenu(menu === 'experiences' ? null : 'experiences')}
                className={`flex items-center gap-1.5 px-4 py-2 text-[13px] font-bold transition-colors ${linkTone} ${
                  isActive('/catalog') ? 'text-brand-500' : ''
                }`}
              >
                Experiences <Chevron open={menu === 'experiences'} />
              </button>

              {/* Mega menu */}
              <div
                className={`absolute left-1/2 top-full w-[40rem] -translate-x-1/2 pt-3 transition-all duration-300 ${
                  menu === 'experiences' ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'
                }`}
              >
                <div className="grid grid-cols-[1fr_13rem] border border-sand-200 bg-white shadow-lift">
                  <ul className="grid grid-cols-2 gap-px bg-sand-100 p-px">
                    {EXPERIENCE_CATEGORIES.map((key, i) => (
                      <li key={key} className="bg-white">
                        <Link
                          href={`/catalog?category=${key}`}
                          className="group/item flex h-full gap-3 p-4 transition-colors hover:bg-sand-50"
                        >
                          <span className="mt-0.5 font-display text-sm italic text-brand-500">0{i + 1}</span>
                          <span>
                            <span className="block text-sm font-bold text-navy-800 group-hover/item:text-brand-600">
                              {CATEGORIES[key].plural}
                            </span>
                            <span className="mt-1 block text-xs leading-relaxed text-navy-800/55">{CATEGORIES[key].blurb}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-col justify-between bg-navy-800 p-5 text-white">
                    <div>
                      <p className="eyebrow">Tailor-made</p>
                      <p className="mt-3 text-lg font-extrabold leading-snug">
                        Not sure where to start? <span className="serif-accent text-brand-400">We&apos;ll plan it.</span>
                      </p>
                    </div>
                    <div className="mt-6 space-y-2">
                      <Link href="/catalog" className="btn btn-primary w-full !px-3 !py-2.5">
                        All experiences
                      </Link>
                      <Link href="/contact" className="block text-center text-[11px] font-bold uppercase tracking-[0.16em] text-white/70 hover:text-white">
                        Ask a local expert →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {NAV.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`relative px-4 py-2 text-[13px] font-bold transition-colors ${linkTone} ${
                  isActive(href) ? '!text-brand-500' : ''
                }`}
              >
                {label}
                {isActive(href) && <span className="absolute inset-x-4 -bottom-0.5 h-0.5 bg-brand-500" aria-hidden="true" />}
              </Link>
            ))}
          </nav>

          {/* Desktop account + CTA */}
          <div className="hidden items-center gap-3 lg:flex">
            {loading ? (
              <span className="h-10 w-24 skeleton" aria-hidden="true" />
            ) : user ? (
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={menu === 'account'}
                  aria-haspopup="true"
                  onClick={() => setMenu(menu === 'account' ? null : 'account')}
                  className={`flex items-center gap-2.5 py-1 text-[13px] font-bold transition-colors ${linkTone}`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-xs font-extrabold text-white">
                    {initials(user.fullName) || 'Y'}
                  </span>
                  <span className="max-w-[9rem] truncate">{user.fullName.split(' ')[0]}</span>
                  <Chevron open={menu === 'account'} />
                </button>
                <div
                  className={`absolute right-0 top-full w-60 pt-3 transition-all duration-300 ${
                    menu === 'account' ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'
                  }`}
                >
                  <div className="border border-sand-200 bg-white py-2 shadow-lift">
                    <p className="border-b border-sand-100 px-4 pb-3 pt-1 text-xs text-navy-800/50">
                      Signed in as
                      <span className="block truncate text-sm font-bold text-navy-800">{user.email}</span>
                    </p>
                    {isStaff && (
                      <Link href="/admin" className="block px-4 py-2.5 text-sm font-semibold text-navy-800 hover:bg-sand-50 hover:text-brand-600">
                        {user.role === 'ADMIN' ? 'Admin portal' : 'Editor portal'}
                      </Link>
                    )}
                    <Link href="/bookings" className="block px-4 py-2.5 text-sm font-semibold text-navy-800 hover:bg-sand-50 hover:text-brand-600">
                      My bookings
                    </Link>
                    <Link href="/wishlist" className="block px-4 py-2.5 text-sm font-semibold text-navy-800 hover:bg-sand-50 hover:text-brand-600">
                      Wishlist
                    </Link>
                    <Link href="/loyalty" className="block px-4 py-2.5 text-sm font-semibold text-navy-800 hover:bg-sand-50 hover:text-brand-600">
                      Loyalty rewards
                    </Link>
                    <button
                      type="button"
                      onClick={logout}
                      className="mt-1 block w-full border-t border-sand-100 px-4 pb-1 pt-3 text-left text-sm font-semibold text-navy-800/60 hover:text-brand-600"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <Link href="/login" className={`px-2 text-[13px] font-bold transition-colors ${linkTone}`}>
                Sign in
              </Link>
            )}
            <Link href="/catalog" className="btn btn-primary !px-5 !py-3">
              Explore trips
            </Link>
          </div>

          {/* Mobile toggle */}
          <button
            type="button"
            className={`-mr-2 p-2 lg:hidden ${solid ? 'text-navy-800' : 'text-white'}`}
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            <span className="relative block h-4 w-6" aria-hidden="true">
              <span className={`absolute left-0 h-0.5 w-6 bg-current transition-all duration-300 ${mobileOpen ? 'top-[7px] rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 top-[7px] h-0.5 w-6 bg-current transition-opacity duration-300 ${mobileOpen ? 'opacity-0' : ''}`} />
              <span className={`absolute left-0 h-0.5 w-6 bg-current transition-all duration-300 ${mobileOpen ? 'top-[7px] -rotate-45' : 'top-[14px]'}`} />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        className={`fixed inset-x-0 bottom-0 top-16 overflow-y-auto bg-navy-950 text-white transition-all duration-500 lg:hidden ${
          mobileOpen ? 'visible opacity-100' : 'invisible -translate-y-3 opacity-0'
        }`}
      >
        <div className="container-x flex min-h-full flex-col py-8">
          <p className="eyebrow">Experiences</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            {EXPERIENCE_CATEGORIES.map((key) => (
              <li key={key}>
                <Link href={`/catalog?category=${key}`} className="text-[15px] font-semibold text-white/85 hover:text-brand-400">
                  {CATEGORIES[key].plural}
                </Link>
              </li>
            ))}
          </ul>

          <nav aria-label="Mobile" className="mt-8 border-t border-white/10 pt-6">
            {[{ href: '/catalog', label: 'All experiences' }, ...NAV, { href: '/contact', label: 'Contact' }].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center justify-between border-b border-white/10 py-4 text-2xl font-extrabold tracking-tight hover:text-brand-400"
              >
                {label}
                <span className="text-brand-500" aria-hidden="true">→</span>
              </Link>
            ))}
          </nav>

          <div className="mt-8">
            {user ? (
              <div className="space-y-3">
                <p className="text-sm text-white/60">
                  Signed in as <span className="font-bold text-white">{user.fullName}</span>
                </p>
                <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
                  {isStaff && (
                    <Link href="/admin" className="border border-white/15 px-3 py-3 text-center">
                      {user.role === 'ADMIN' ? 'Admin portal' : 'Editor portal'}
                    </Link>
                  )}
                  <Link href="/bookings" className="border border-white/15 px-3 py-3 text-center">My bookings</Link>
                  <Link href="/wishlist" className="border border-white/15 px-3 py-3 text-center">Wishlist</Link>
                  <Link href="/loyalty" className="border border-white/15 px-3 py-3 text-center">Loyalty</Link>
                </div>
                <button type="button" onClick={logout} className="text-sm font-bold text-brand-400">
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link href="/login" className="btn btn-ghost-light">Sign in</Link>
                <Link href="/register" className="btn btn-primary">Join free</Link>
              </div>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between pt-10 text-xs text-white/50">
            <span>Pricing shown for</span>
            <NationalityBadge tone="light" />
          </div>
        </div>
      </div>
    </header>
  );
}
