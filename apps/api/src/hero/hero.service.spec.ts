import { mkdtempSync, readdirSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { BadRequestException } from '@nestjs/common';

// UPLOADS_DIR is read when the module loads, so point it at a scratch folder first.
const dir = mkdtempSync(join(tmpdir(), 'hero-'));
process.env.UPLOADS_DIR = dir;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { HeroService } = require('./hero.service') as typeof import('./hero.service');

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
const jpeg = (size = JPEG.length) => ({ buffer: JPEG, mimetype: 'image/jpeg', size });

describe('HeroService', () => {
  let invalidateHero: jest.Mock;
  let service: InstanceType<typeof HeroService>;

  beforeEach(() => {
    rmSync(join(dir, 'hero'), { recursive: true, force: true });
    invalidateHero = jest.fn();
    service = new HeroService({ invalidateHero } as never);
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('reports no custom images before any upload', async () => {
    await expect(service.current()).resolves.toEqual({ tours: null, flights: null, hotels: null, buses: null });
  });

  it('stores an upload under a new versioned name and refreshes the pages that show it', async () => {
    const url = await service.replace('flights', jpeg());
    expect(url).toMatch(/^\/uploads\/hero\/flights-\d+\.jpg$/);
    expect(invalidateHero).toHaveBeenCalledWith(['/', '/flights']);
    expect((await service.current()).flights).toBe(url);
  });

  it('keeps only the latest file per slot', async () => {
    await service.replace('buses', jpeg());
    await new Promise((r) => setTimeout(r, 5));
    const latest = await service.replace('buses', jpeg());
    expect(readdirSync(join(dir, 'hero'))).toEqual([latest!.split('/').pop()]);
  });

  it('resets a slot back to the site default', async () => {
    await service.replace('hotels', jpeg());
    await service.reset('hotels');
    expect((await service.current()).hotels).toBeNull();
  });

  it('rejects files that are not really images', async () => {
    await expect(service.replace('tours', { buffer: Buffer.from('<svg/>'), mimetype: 'image/jpeg', size: 6 })).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.replace('tours', { buffer: JPEG, mimetype: 'image/gif', size: JPEG.length })).rejects.toThrow(
      BadRequestException,
    );
    expect(invalidateHero).not.toHaveBeenCalled();
  });
});
