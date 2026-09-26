import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { mkdir, readdir, rename, unlink, writeFile } from 'fs/promises';
import { join } from 'path';
import { UPLOADS_DIR } from '../common/uploads-dir';
import { IMAGE_EXT, hasValidImageSignature } from '../common/image-signature';
import { CacheInvalidationService } from '../common/cache-invalidation.service';

export const HERO_SLOTS = ['tours', 'flights', 'hotels', 'buses'] as const;
export type HeroSlot = (typeof HERO_SLOTS)[number];

export const HERO_MAX_BYTES = 8 * 1024 * 1024;
const HERO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const HERO_DIR = join(UPLOADS_DIR, 'hero');

// Files are named <slot>-<timestamp>.<ext>: every upload gets a new URL, so the
// year-long immutable cache on /uploads stays correct.
const FILE_PATTERN = /^(tours|flights|hotels|buses)-(\d+)\.(jpg|png|webp)$/;

/** Web pages that show each slot's image. */
const PAGES: Record<HeroSlot, string[]> = {
  tours: ['/'],
  flights: ['/', '/flights'],
  hotels: ['/', '/hotels'],
  buses: ['/', '/buses'],
};

@Injectable()
export class HeroService {
  private readonly logger = new Logger(HeroService.name);

  constructor(private readonly cacheInvalidation: CacheInvalidationService) {}

  isSlot(value: string): value is HeroSlot {
    return (HERO_SLOTS as readonly string[]).includes(value);
  }

  private async files(): Promise<string[]> {
    try {
      return (await readdir(HERO_DIR)).filter((f) => FILE_PATTERN.test(f));
    } catch {
      return []; // folder not created yet
    }
  }

  /** Latest uploaded image per slot, as a path under /uploads (null = use the site default). */
  async current(): Promise<Record<HeroSlot, string | null>> {
    const latest: Record<HeroSlot, { file: string; at: number } | null> = { tours: null, flights: null, hotels: null, buses: null };
    for (const file of await this.files()) {
      const [, slot, at] = FILE_PATTERN.exec(file)!;
      const prev = latest[slot as HeroSlot];
      if (!prev || Number(at) > prev.at) latest[slot as HeroSlot] = { file, at: Number(at) };
    }
    return Object.fromEntries(
      HERO_SLOTS.map((slot) => [slot, latest[slot] ? `/uploads/hero/${latest[slot]!.file}` : null]),
    ) as Record<HeroSlot, string | null>;
  }

  async replace(slot: HeroSlot, file: { buffer: Buffer; mimetype: string; size: number }) {
    if (!HERO_TYPES.includes(file.mimetype)) throw new BadRequestException('Use a JPG, PNG or WebP image.');
    if (file.size > HERO_MAX_BYTES) throw new BadRequestException('Hero images must be under 8 MB.');
    if (!hasValidImageSignature(file.buffer, file.mimetype)) {
      throw new BadRequestException('The uploaded file is not a valid image.');
    }

    await mkdir(HERO_DIR, { recursive: true });
    const name = `${slot}-${Date.now()}${IMAGE_EXT[file.mimetype]}`;
    // Write under a temporary name first so nobody is ever served a half-written file.
    await writeFile(join(HERO_DIR, `${name}.tmp`), file.buffer);
    await rename(join(HERO_DIR, `${name}.tmp`), join(HERO_DIR, name));
    await this.removeOthers(slot, name);
    await this.cacheInvalidation.invalidateHero(PAGES[slot]);
    return (await this.current())[slot];
  }

  /** Go back to the site's built-in image for this slot. */
  async reset(slot: HeroSlot) {
    await this.removeOthers(slot);
    await this.cacheInvalidation.invalidateHero(PAGES[slot]);
  }

  private async removeOthers(slot: HeroSlot, keep?: string) {
    for (const file of await this.files()) {
      if (file.startsWith(`${slot}-`) && file !== keep) {
        await unlink(join(HERO_DIR, file)).catch((err) => this.logger.warn(`Could not remove ${file}: ${err.message}`));
      }
    }
  }
}
