'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { authApi, type AuthUser } from './api';

const TOKEN_KEY = 'yatra_token';

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const v = document.cookie.match('(^|;) ?' + name + '=([^;]*)(;|$)');
  return v ? decodeURIComponent(v[2]) : null;
}

// Session cookie (no max-age/expires) — automatically deleted by browser upon browser closure
function setSessionCookie(name: string, value: string) {
  if (typeof document === 'undefined') return;
  const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; SameSite=Lax${isSecure ? '; Secure' : ''}`;
}

function removeCookie(name: string) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  /** `next` is where to go afterwards — same-site paths only. */
  login: (email: string, password: string, next?: string | null) => Promise<void>;
  register: (
    data: {
      email: string;
      password: string;
      fullName: string;
      phone?: string;
    },
    next?: string | null,
  ) => Promise<void>;
  logout: () => void;
}

/**
 * Only follow redirects to paths on this site: "/bookings/new?x=1" is fine,
 * "https://evil.test" or "//evil.test" (protocol-relative) are not.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null;
  return next;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<AuthUser | null>(null);
  const [token, setToken]     = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Hydrate from browser session storage / session cookie on mount
  useEffect(() => {
    // Erase any legacy persistent localStorage token to enforce browser closure re-login
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
    }

    let stored = typeof window !== 'undefined' ? sessionStorage.getItem(TOKEN_KEY) : null;
    if (!stored) {
      stored = getCookie(TOKEN_KEY);
    }
    if (!stored) {
      setLoading(false);
      return;
    }

    setToken(stored);
    authApi
      .me(stored)
      .then((u) => setUser(u))
      .catch(() => {
        // Token expired or invalid — clear session
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(TOKEN_KEY);
        }
        removeCookie(TOKEN_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string, next?: string | null) {
    const { accessToken } = await authApi.login({ email, password });
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(TOKEN_KEY, accessToken);
      localStorage.removeItem(TOKEN_KEY); // Clean up any persistent token
    }
    setSessionCookie(TOKEN_KEY, accessToken);
    setToken(accessToken);
    const me = await authApi.me(accessToken);
    setUser(me);
    // Return travellers to what they were doing (e.g. a checkout); admins land on the dashboard.
    const destination = safeNextPath(next);
    if (destination) {
      router.push(destination);
    } else if (me.role === 'ADMIN') {
      router.push('/admin');
    } else {
      router.push('/');
    }
  }

  async function register(
    data: {
      email: string;
      password: string;
      fullName: string;
      phone?: string;
    },
    next?: string | null,
  ) {
    await authApi.register(data);
    await login(data.email, data.password, next);
  }

  function logout() {
    authApi.logout().catch(() => {});
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(TOKEN_KEY);
    }
    removeCookie(TOKEN_KEY);
    setToken(null);
    setUser(null);
    router.push('/');
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be called inside <AuthProvider>');
  return ctx;
}
