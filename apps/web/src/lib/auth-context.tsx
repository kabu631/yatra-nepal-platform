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

function setPersistentCookie(name: string, value: string, days = 30) {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax${isSecure ? '; Secure' : ''}`;
}

function removeCookie(name: string) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<AuthUser | null>(null);
  const [token, setToken]     = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Hydrate from localStorage or 30-day persistent cookie on mount
  useEffect(() => {
    let stored = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
    if (!stored) {
      stored = getCookie(TOKEN_KEY);
    }
    if (!stored) {
      setLoading(false);
      return;
    }
    setToken(stored);
    setPersistentCookie(TOKEN_KEY, stored, 30);
    authApi
      .me(stored)
      .then((u) => setUser(u))
      .catch(() => {
        // Token expired or invalid — clear it
        localStorage.removeItem(TOKEN_KEY);
        removeCookie(TOKEN_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const { accessToken } = await authApi.login({ email, password });
    localStorage.setItem(TOKEN_KEY, accessToken);
    setPersistentCookie(TOKEN_KEY, accessToken, 30);
    setToken(accessToken);
    const me = await authApi.me(accessToken);
    setUser(me);
    if (me.role === 'ADMIN') {
      router.push('/admin');
    } else {
      router.push('/');
    }
  }

  async function register(data: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
  }) {
    await authApi.register(data);
    await login(data.email, data.password);
  }

  function logout() {
    authApi.logout().catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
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
