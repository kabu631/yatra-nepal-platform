import { statSync } from 'fs';
import path from 'path';
import { heroApi, type HeroSlot } from './api';

export type { HeroSlot };

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

/** An image bundled in public/hero at build time — the fallback when none was uploaded. */
function bundled(slot: HeroSlot): string | null {
  try {
    const stats = statSync(path.join(process.cwd(), 'public', 'hero', `${slot}.jpg`));
    // The modification time versions the URL, so each file can be cached indefinitely.
    return `/hero/${slot}.jpg?v=${Math.floor(stats.mtimeMs)}`;
  } catch {
    return null;
  }
}

/**
 * URL of the hero image for a slot, or null to use the page's own photography.
 * Admin → Hero images uploads to the API (persistent storage, works on any host);
 * those win over images bundled in public/hero.
 */
export async function heroImage(slot: HeroSlot): Promise<string | null> {
  const uploaded = await heroApi.current().catch(() => null);
  const url = uploaded?.[slot];
  return url ? `${API_BASE}${url}` : bundled(slot);
}
