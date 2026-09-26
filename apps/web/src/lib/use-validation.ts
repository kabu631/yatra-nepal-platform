'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { hasErrors, todayLocal, type Errors } from './validation';

/**
 * Today's date (yyyy-mm-dd) in the visitor's time zone. Empty during server
 * rendering and the first paint, so the HTML matches on both sides; inputs that
 * use it as `min` should set suppressHydrationWarning.
 */
export function useToday(): string {
  const [today, setToday] = useState('');
  useEffect(() => setToday(todayLocal()), []);
  return today;
}

/**
 * Per-form validation state. `check(errors)` shows the messages and moves focus
 * to the first invalid field; `clear(key)` hides a message once the visitor edits
 * that field; `invalid(key, id)` gives an input its aria attributes, which also
 * turn the `field` style red. Forms use `noValidate` so these messages replace the
 * browser's own bubbles, while min/max attributes still shape the date pickers.
 */
export function useValidation<K extends string, E extends HTMLElement = HTMLFormElement>() {
  const [errors, setErrors] = useState<Errors<K>>({});
  const formRef = useRef<E>(null);

  const check = useCallback((next: Errors<K>): boolean => {
    setErrors(next);
    if (!hasErrors(next)) return true;
    requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
    return false;
  }, []);

  const clear = useCallback((...keys: K[]) => {
    setErrors((current) => (keys.some((k) => current[k]) ? { ...current, ...Object.fromEntries(keys.map((k) => [k, undefined])) } : current));
  }, []);

  const invalid = useCallback(
    (key: K, id: string) =>
      errors[key] ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-error` } : { 'aria-invalid': undefined, 'aria-describedby': undefined },
    [errors],
  );

  return { errors, check, clear, invalid, formRef, setErrors };
}
