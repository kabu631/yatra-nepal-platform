'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import NationalityBadge from './nationality-badge';

export default function Header() {
  const { user, logout, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 transition-all duration-300">
      {/* ── Top Info Bar ── */}
      <div className="bg-[#19284D] text-slate-200 text-xs py-2.5 px-4 border-b border-slate-700/60">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5 hover:text-[#FF5B00] transition-colors">
              <svg className="w-3.5 h-3.5 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span>+977 1 4567890</span>
            </span>
            <span className="hidden sm:flex items-center gap-1.5 hover:text-[#FF5B00] transition-colors">
              <svg className="w-3.5 h-3.5 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span>support@yatranepal.com</span>
            </span>
            <span className="hidden md:inline-flex text-slate-300 border-l border-slate-700 pl-4 font-medium">
              ✨ 100% Verified Local Operators &amp; Guaranteed Departures
            </span>
          </div>

          <div className="flex items-center gap-4">
            <NationalityBadge />
          </div>
        </div>
      </div>

      {/* ── Main Sticky Navbar ── */}
      <div className="bg-white border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-[#19284D] text-[#FF5B00] flex items-center justify-center font-bold shadow-sm group-hover:scale-105 transition-transform duration-300">
              <svg className="w-6 h-6 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-2xl font-bold tracking-tight text-[#19284D] leading-none">
                Yatra<span className="text-[#FF5B00]">Nepal</span>
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mt-0.5">
                Luxury &amp; Adventure
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 text-sm font-bold text-[#19284D]">
            <Link
              href="/catalog"
              className="px-4 py-2 hover:text-[#FF5B00] hover:bg-slate-50 transition-all"
            >
              Explore Tours
            </Link>
            <Link
              href="/flights"
              className="px-4 py-2 hover:text-[#FF5B00] hover:bg-slate-50 transition-all"
            >
              Flights
            </Link>
            <Link
              href="/buses"
              className="px-4 py-2 hover:text-[#FF5B00] hover:bg-slate-50 transition-all"
            >
              Buses
            </Link>
            <Link
              href="/hotels"
              className="px-4 py-2 hover:text-[#FF5B00] hover:bg-slate-50 transition-all"
            >
              Hotels
            </Link>
            <Link
              href="/blog"
              className="px-4 py-2 hover:text-[#FF5B00] hover:bg-slate-50 transition-all"
            >
              Blog
            </Link>
            <Link
              href="/about"
              className="px-4 py-2 hover:text-[#FF5B00] hover:bg-slate-50 transition-all"
            >
              About
            </Link>

            {user && (
              <>
                {user.role === 'CUSTOMER' && (
                  <>
                    <Link
                      href="/bookings"
                      className="px-4 py-2 hover:text-[#FF5B00] hover:bg-slate-50 transition-all"
                    >
                      Bookings
                    </Link>
                    <Link
                      href="/loyalty"
                      className="px-4 py-2 hover:text-[#FF5B00] hover:bg-slate-50 transition-all"
                    >
                      Loyalty
                    </Link>
                  </>
                )}
                {(user.role === 'ADMIN' || user.role === 'EDITOR') && (
                  <Link
                    href="/admin"
                    className="px-4 py-2 bg-[#19284D] text-white hover:bg-slate-800 transition-colors text-xs font-extrabold ml-2"
                  >
                    {user.role === 'ADMIN' ? 'Admin Portal' : 'Editor Portal'}
                  </Link>
                )}
              </>
            )}
          </nav>

          {/* Desktop Right CTA / User Action */}
          <div className="hidden lg:flex items-center gap-3">
            {loading ? (
              <div className="w-24 h-10 bg-slate-100 animate-pulse" />
            ) : user ? (
              <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
                <div className="flex flex-col text-right">
                  <span className="text-xs text-slate-400 font-medium">Logged in</span>
                  <span className="text-sm font-extrabold text-[#19284D]">{user.fullName}</span>
                </div>
                <button
                  onClick={logout}
                  className="text-xs bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-[#FF5B00] px-4 py-2.5 font-bold transition-colors cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="text-sm font-extrabold text-[#19284D] hover:text-[#FF5B00] px-4 py-2.5 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="text-sm font-extrabold bg-[#FF5B00] hover:bg-[#e05000] text-white px-6 py-2.5 shadow-md shadow-[#FF5B00]/20 transition-all duration-300 uppercase tracking-wider"
                >
                  Book Now →
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Hamburger Toggle */}
          <button
            className="lg:hidden p-2 text-[#19284D] hover:bg-slate-100 transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Navigation Menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

        </div>
      </div>

      {/* Mobile Slide-down Menu */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-5 py-4 flex flex-col gap-3 text-sm font-bold text-[#19284D] shadow-xl">
          <Link href="/catalog" onClick={() => setMobileOpen(false)} className="py-2 border-b border-slate-100">
            Explore Tours &amp; Treks
          </Link>
          <Link href="/flights" onClick={() => setMobileOpen(false)} className="py-2 border-b border-slate-100">
            Flights
          </Link>
          <Link href="/buses" onClick={() => setMobileOpen(false)} className="py-2 border-b border-slate-100">
            Buses
          </Link>
          <Link href="/hotels" onClick={() => setMobileOpen(false)} className="py-2 border-b border-slate-100">
            Hotels
          </Link>
          <Link href="/blog" onClick={() => setMobileOpen(false)} className="py-2 border-b border-slate-100">
            Blog &amp; Travel Guides
          </Link>
          <Link href="/about" onClick={() => setMobileOpen(false)} className="py-2 border-b border-slate-100">
            About Us
          </Link>

          {user ? (
            <div className="pt-2 flex flex-col gap-2">
              <span className="text-xs text-slate-400">Signed in as {user.fullName}</span>
              {user.role === 'CUSTOMER' && (
                <>
                  <Link href="/bookings" onClick={() => setMobileOpen(false)} className="text-[#19284D] font-bold">
                    My Bookings
                  </Link>
                  <Link href="/loyalty" onClick={() => setMobileOpen(false)} className="text-[#19284D] font-bold">
                    Loyalty Program
                  </Link>
                </>
              )}
              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="text-left text-[#FF5B00] font-bold py-1"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="pt-3 flex gap-3">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 border border-slate-200 font-bold text-[#19284D]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 bg-[#FF5B00] text-white font-extrabold shadow-md shadow-[#FF5B00]/20 uppercase tracking-wider"
              >
                Book Now →
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
