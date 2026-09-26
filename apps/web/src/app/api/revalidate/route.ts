import { timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

/**
 * Called by the API after content changes so cached pages refresh immediately.
 * Body: { secret, tags?: string[], paths?: string[] } (legacy { tag, path } also accepted).
 */
const DEV_SECRET = 'yatra-nepal-revalidate-secret'; // must match the API's development fallback

function expectedSecret(): string | null {
  if (process.env.REVALIDATE_SECRET) return process.env.REVALIDATE_SECRET;
  return process.env.NODE_ENV === 'production' ? null : DEV_SECRET;
}

function secretMatches(given: unknown, expected: string): boolean {
  if (typeof given !== 'string') return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const asList = (value: unknown): string[] =>
  (Array.isArray(value) ? value : value ? [value] : []).filter((v): v is string => typeof v === 'string' && v.length > 0 && v.length < 200);

export async function POST(req: NextRequest) {
  const expected = expectedSecret();
  if (!expected) {
    return NextResponse.json({ message: 'Revalidation is not configured (set REVALIDATE_SECRET)' }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (!secretMatches(body.secret, expected)) {
    return NextResponse.json({ message: 'Invalid secret' }, { status: 401 });
  }

  const tags = [...asList(body.tags), ...asList(body.tag)];
  const paths = [...asList(body.paths), ...asList(body.path)].filter((p) => p.startsWith('/'));
  tags.forEach((tag) => revalidateTag(tag));
  paths.forEach((path) => revalidatePath(path));

  return NextResponse.json({ revalidated: true, tags, paths, now: Date.now() });
}
