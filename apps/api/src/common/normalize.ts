import type { TransformFnParams } from 'class-transformer';

/**
 * Shared DTO transforms and patterns.
 *
 * Emails are matched case-insensitively by trimming and lower-casing them on the
 * way in, so "Sita@Mail.com " signs in to the same account as "sita@mail.com".
 */
export const normalizeEmail = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export const trimString = ({ value }: TransformFnParams): unknown => (typeof value === 'string' ? value.trim() : value);

/** Digits with optional +, spaces, dashes and brackets — e.g. +977 9800000000. */
export const PHONE_PATTERN = /^\+?[0-9\s\-()]{7,20}$/;
export const PHONE_MESSAGE = 'Phone must be a valid phone number (e.g. +977 9800000000)';
