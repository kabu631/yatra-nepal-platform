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
  }
}
