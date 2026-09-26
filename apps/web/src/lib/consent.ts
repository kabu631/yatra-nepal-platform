/**
 * Cookie consent state, shared by the banner and anything that sets optional
 * cookies. Essential cookies (sign-in session, pricing choice) never need it.
 *
 * Optional scripts (see components/analytics.tsx) load only when
 * `hasAnalyticsConsent()` is true, and listen for CONSENT_EVENT to start
 * as soon as the visitor agrees.
 */
export const CONSENT_COOKIE = 'yatra_cookie_consent';
export const CONSENT_EVENT = 'yatra:consent';
/** Dispatch on window to reopen the cookie banner (footer "Cookie settings"). */
export const OPEN_CONSENT_EVENT = 'yatra:open-consent';

export type ConsentChoice = 'all' | 'essential';

const SIX_MONTHS = 180 * 24 * 60 * 60;

export function readConsent(): ConsentChoice | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`));
  const value = match ? decodeURIComponent(match[1]) : null;
  return value === 'all' || value === 'essential' ? value : null;
}

export function saveConsent(choice: ConsentChoice) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${CONSENT_COOKIE}=${choice}; path=/; max-age=${SIX_MONTHS}; SameSite=Lax${secure}`;
  window.dispatchEvent(new CustomEvent<ConsentChoice>(CONSENT_EVENT, { detail: choice }));
}

export function hasAnalyticsConsent(): boolean {
  return readConsent() === 'all';
}
