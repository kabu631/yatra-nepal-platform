'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import NationalityBadge from './nationality-badge';

export default function Header() {
  const { user, logout, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-xl text-red-600">
          <span aria-hidden>🏔</span>
          <span>Yatra Nepal</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-gray-600">
          <Link href="/catalog" className="px-3 py-2 rounded-lg hover:bg-gray-50 hover:text-red-600 transition-colors">
            Explore
          </Link>
          <Link href="/flights" className="px-3 py-2 rounded-lg hover:bg-sky-50 hover:text-sky-700 transition-colors flex items-center gap-1.5">
            <span>✈️</span> Flights
          </Link>
          <Link href="/buses" className="px-3 py-2 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 transition-colors flex items-center gap-1.5">
            <span>🚌</span> Buses
          </Link>
          <Link href="/hotels" className="px-3 py-2 rounded-lg hover:bg-rose-50 hover:text-rose-700 transition-colors flex items-center gap-1.5">
            <span>🏨</span> Hotels
          </Link>
          <Link href="/blog" className="px-3 py-2 rounded-lg hover:bg-gray-50 hover:text-red-600 transition-colors">
            Blog
          </Link>
          <Link href="/about" className="px-3 py-2 rounded-lg hover:bg-gray-50 hover:text-red-600 transition-colors">
            About
          </Link>
          {user && (
            <>
              {user.role === 'CUSTOMER' && (
                <>
                  <Link href="/bookings" className="hover:text-red-600 transition-colors">
                    My Bookings
                  </Link>
                  <Link href="/loyalty" className="hover:text-red-600 transition-colors">
                    Loyalty
                  </Link>
                </>
              )}
              {(user.role === 'ADMIN' || user.role === 'EDITOR') && (
                <Link href="/admin" className="hover:text-red-600 transition-colors">
                  {user.role === 'ADMIN' ? 'Admin' : 'Editor'}
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Desktop auth */}
        <div className="hidden md:flex items-center gap-3">
          <NationalityBadge />
          {loading ? (
            <div className="w-20 h-8 bg-gray-100 rounded animate-pulse" />
          ) : user ? (
            <>
              <span className="text-sm text-gray-700 font-medium">{user.fullName}</span>
              <button
                onClick={logout}
                className="text-sm text-gray-500 hover:text-red-600 transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm text-gray-600 hover:text-red-600 transition-colors font-medium"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="text-sm bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 text-gray-600 text-lg"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 px-4 py-3 flex flex-col gap-3 text-sm font-medium text-gray-700">
          <Link href="/catalog" onClick={() => setMobileOpen(false)}>Explore</Link>
          <Link href="/flights" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 text-sky-700">
            <span>✈️</span> Flights
          </Link>
          <Link href="/buses" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 text-indigo-700">
            <span>🚌</span> Buses
          </Link>
          <Link href="/hotels" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 text-rose-700">
            <span>🏨</span> Hotels
          </Link>
          <Link href="/blog" onClick={() => setMobileOpen(false)}>Blog</Link>
          <Link href="/about" onClick={() => setMobileOpen(false)}>About Us</Link>
          <Link href="/contact" onClick={() => setMobileOpen(false)}>Contact Us</Link>
          {user ? (
            <>
              {user.role === 'CUSTOMER' && (
                <>
                  <Link href="/bookings" onClick={() => setMobileOpen(false)}>
                    My Bookings
                  </Link>
                  <Link href="/loyalty" onClick={() => setMobileOpen(false)}>
                    Loyalty
                  </Link>
                </>
              )}
              {(user.role === 'ADMIN' || user.role === 'EDITOR') && (
                <Link href="/admin" onClick={() => setMobileOpen(false)}>
                  {user.role === 'ADMIN' ? 'Admin' : 'Editor'}
                </Link>
              )}
              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="text-left text-red-600"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                Sign in
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)}>
                Register
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
