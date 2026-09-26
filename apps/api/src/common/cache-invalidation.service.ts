import { Injectable, Inject, Logger } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

@Injectable()
export class CacheInvalidationService {
  private readonly logger = new Logger(CacheInvalidationService.name);

  constructor(@Inject(CACHE_MANAGER) private readonly cacheManager: Cache) {}

  /**
   * Invalidate specific key
   */
  async invalidateKey(key: string): Promise<void> {
    try {
      await this.cacheManager.del(key);
      this.logger.log(`Invalidated cache key: ${key}`);
    } catch (err) {
      this.logger.error(`Failed to invalidate cache key ${key}`, err);
    }
  }

  /**
   * Clear all cache entries
   */
  async resetAll(): Promise<void> {
    try {
      const store = this.cacheManager as any;
      if (typeof store.reset === 'function') {
        await store.reset();
      } else if (typeof store.clear === 'function') {
        await store.clear();
      } else if (store.store && typeof store.store.reset === 'function') {
        await store.store.reset();
      }
      this.logger.log('Reset entire API cache store');
    } catch (err) {
      this.logger.error('Failed to reset cache store', err);
    }
  }

  /**
   * Invalidate catalog keys when products or departures change
   */
  async invalidateCatalog(slug?: string): Promise<void> {
    if (slug) {
      await this.invalidateKey(`catalog:${slug}`);
    }
    await this.resetAll();

    // Every cached web page that shows products (home, listings, detail pages)
    // tags its catalog fetches with "catalog", so one tag refreshes them all.
    await this.revalidateWeb({ tags: ['catalog'], paths: slug ? [`/catalog/${slug}`] : [] });
  }

  /** Refresh pages after a site setting (e.g. the contact map) changes. */
  async invalidateSettings(paths: string[]): Promise<void> {
    await this.revalidateWeb({ tags: ['settings'], paths });
  }

  /** Refresh pages that show hero images after one is replaced. */
  async invalidateHero(paths: string[]): Promise<void> {
    await this.revalidateWeb({ tags: ['hero'], paths });
  }

  /** Refresh cached web pages after blog posts or CMS pages change. */
  async invalidateContent(kind: 'blog' | 'cms'): Promise<void> {
    await this.revalidateWeb({ tags: [kind] });
  }

  /**
   * Ask the Next.js app to drop cached pages. Non-critical: pages also refresh on
   * their own revalidate timer, so failures are logged rather than thrown.
   */
  private async revalidateWeb(payload: { tags?: string[]; paths?: string[] }): Promise<void> {
    const secret =
      process.env.REVALIDATE_SECRET ??
      // Development convenience only — must match the web app's dev fallback.
      (process.env.NODE_ENV === 'production' ? undefined : 'yatra-nepal-revalidate-secret');
    if (!secret) {
      this.logger.warn('REVALIDATE_SECRET is not set; skipping web page revalidation');
      return;
    }

    // WEB_ORIGIN may list several origins for CORS; the first is the canonical site.
    // WEB_INTERNAL_URL lets containers reach the web app on a private address.
    const webUrl =
      process.env.WEB_INTERNAL_URL ??
      (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',')[0].trim();

    try {
      const res = await fetch(`${webUrl}/api/revalidate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, secret }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        this.logger.warn(`Web revalidation responded ${res.status}`);
        return;
      }
      this.logger.log(`Revalidated web cache: ${JSON.stringify(payload)}`);
    } catch (err) {
      this.logger.warn(`Web revalidation failed (${(err as Error).message}); pages will refresh on their timer`);
    }
  }
}
