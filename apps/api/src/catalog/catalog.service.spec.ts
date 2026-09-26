import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ServiceCategory, Currency } from '@prisma/client';
import { CatalogService } from './catalog.service';
import { PrismaService } from '../prisma/prisma.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let prismaPackage: {
    count: jest.Mock;
    findMany: jest.Mock;
    findFirst: jest.Mock;
  };
  let prismaReview: { groupBy: jest.Mock };
  let queryRaw: jest.Mock;

  type Dep = { id: string; startDate: Date; endDate: Date; totalSlots: number; bookedSlots: number };
  const makeProduct = (
    overrides: Partial<{
      id: string;
      category: ServiceCategory;
      priceAmount: number;
      slug: string;
      title: string;
      location: string;
      departures: Dep[];
    }> = {},
  ) => ({
    id: overrides.id ?? 'pkg-1',
    title: overrides.title ?? 'EBC Trek',
    slug: overrides.slug ?? 'ebc-trek',
    category: overrides.category ?? ServiceCategory.TREKKING,
    location: overrides.location ?? 'Khumbu, Nepal',
    durationDays: 14,
    priceAmount: overrides.priceAmount ?? 8_500_000,
    priceCurrency: Currency.NPR,
    maxGroupSize: 12,
    images: [],
    highlights: [],
    supplier: { name: 'Cliff Nepal', slug: 'cliff-nepal-adventure' },
    departures: overrides.departures ?? [],
  });

  const inDays = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);
  const openDeparture = (id: string, bookedSlots = 2): Dep =>
    ({ id, startDate: inDays(20), endDate: inDays(21), totalSlots: 10, bookedSlots });

  /** Route findMany calls by intent (bookable pool vs similar) rather than call order. */
  const catalog = (pool: unknown[], similar: unknown[] = []) =>
    prismaPackage.findMany.mockImplementation(async (args: { where?: { departures?: unknown } }) =>
      args.where?.departures ? pool : similar,
    );

  beforeEach(async () => {
    prismaPackage = { count: jest.fn(), findMany: jest.fn(), findFirst: jest.fn() };
    prismaPackage.findMany.mockResolvedValue([]);
    prismaReview = { groupBy: jest.fn().mockResolvedValue([]) };
    queryRaw = jest.fn().mockResolvedValue([]);

    const module = await Test.createTestingModule({
      providers: [
        CatalogService,
        { provide: PrismaService, useValue: { tourPackage: prismaPackage, review: prismaReview, $queryRaw: queryRaw } },
      ],
    }).compile();

    service = module.get(CatalogService);
  });

  afterEach(() => jest.clearAllMocks());

  // ── list ──────────────────────────────────────────────────────────────────

  describe('list', () => {
    it('returns paginated results with correct meta', async () => {
      prismaPackage.count.mockResolvedValue(10);
      prismaPackage.findMany.mockResolvedValue([makeProduct(), makeProduct({ id: 'pkg-2' })]);

      const result = await service.list({ page: 1, limit: 2 });

      expect(result.meta).toEqual({ total: 10, page: 1, limit: 2, totalPages: 5 });
      expect(result.data).toHaveLength(2);
    });

    it('defaults to page 1, limit 12', async () => {
      prismaPackage.count.mockResolvedValue(0);
      prismaPackage.findMany.mockResolvedValue([]);

      await service.list({});

      expect(prismaPackage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 12 }),
      );
    });

    it('passes category filter to the where clause', async () => {
      prismaPackage.count.mockResolvedValue(3);
      prismaPackage.findMany.mockResolvedValue([]);

      await service.list({ category: ServiceCategory.TREKKING });

      expect(prismaPackage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isActive: true, category: ServiceCategory.TREKKING }),
        }),
      );
    });

    it('passes price range filters to the where clause', async () => {
      prismaPackage.count.mockResolvedValue(2);
      prismaPackage.findMany.mockResolvedValue([]);

      await service.list({ minPrice: 500_000, maxPrice: 5_000_000 });

      expect(prismaPackage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            priceAmount: { gte: 500_000, lte: 5_000_000 },
          }),
        }),
      );
    });

    it('only passes gte when only minPrice is set', async () => {
      prismaPackage.count.mockResolvedValue(0);
      prismaPackage.findMany.mockResolvedValue([]);

      await service.list({ minPrice: 1_000_000 });

      expect(prismaPackage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ priceAmount: { gte: 1_000_000 } }),
        }),
      );
    });

    it('skips correctly for page 2', async () => {
      prismaPackage.count.mockResolvedValue(25);
      prismaPackage.findMany.mockResolvedValue([]);

      await service.list({ page: 2, limit: 10 });

      expect(prismaPackage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 }),
      );
    });

    it('passes location filter as case-insensitive contains', async () => {
      prismaPackage.count.mockResolvedValue(1);
      prismaPackage.findMany.mockResolvedValue([]);

      await service.list({ location: 'Pokhara' });

      expect(prismaPackage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            location: { contains: 'Pokhara', mode: 'insensitive' },
          }),
        }),
      );
    });

    it('only shows isActive: true products', async () => {
      prismaPackage.count.mockResolvedValue(0);
      prismaPackage.findMany.mockResolvedValue([]);

      await service.list({});

      const call = prismaPackage.findMany.mock.calls[0][0];
      expect(call.where.isActive).toBe(true);
    });

    it('only selects upcoming active departures, next one first', async () => {
      prismaPackage.count.mockResolvedValue(0);
      prismaPackage.findMany.mockResolvedValue([]);
      const before = Date.now();

      await service.list({});

      const departures = prismaPackage.findMany.mock.calls[0][0].select.departures;
      expect(departures.take).toBe(1);
      expect(departures.orderBy).toEqual({ startDate: 'asc' });
      expect(departures.where.isActive).toBe(true);
      expect(departures.where.startDate.gte.getTime()).toBeGreaterThanOrEqual(before);
    });

    it('attaches approved-review ratings, defaulting to no rating', async () => {
      prismaPackage.count.mockResolvedValue(2);
      prismaPackage.findMany.mockResolvedValue([makeProduct({ id: 'pkg-1' }), makeProduct({ id: 'pkg-2' })]);
      prismaReview.groupBy.mockResolvedValue([
        { packageId: 'pkg-1', _avg: { rating: 4.666 }, _count: { _all: 3 } },
      ]);

      const result = await service.list({});

      expect(prismaReview.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          by: ['packageId'],
          where: { packageId: { in: ['pkg-1', 'pkg-2'] }, status: 'APPROVED' },
        }),
      );
      expect(result.data[0].rating).toEqual({ average: 4.7, count: 3 });
      expect(result.data[1].rating).toEqual({ average: null, count: 0 });
    });

    it('skips the rating query when there are no results', async () => {
      prismaPackage.count.mockResolvedValue(0);
      prismaPackage.findMany.mockResolvedValue([]);

      await service.list({});

      expect(prismaReview.groupBy).not.toHaveBeenCalled();
    });
  });

  // ── getBySlug ─────────────────────────────────────────────────────────────

  describe('getBySlug', () => {
    it('returns the product for a valid slug', async () => {
      const product = makeProduct({ slug: 'ebc-trek' });
      prismaPackage.findFirst.mockResolvedValue(product);

      const result = await service.getBySlug('ebc-trek');

      expect(result.slug).toBe('ebc-trek');
      expect(prismaPackage.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { slug: 'ebc-trek', isActive: true },
        }),
      );
    });

    it('offers bookable, same-area add-ons as "frequently booked together"', async () => {
      prismaPackage.findFirst.mockResolvedValue(
        makeProduct({ id: 'flight', category: ServiceCategory.FLIGHT, title: 'Kathmandu - Pokhara Flight', location: 'Kathmandu to Pokhara' }),
      );
      catalog([
        makeProduct({ id: 'para', category: ServiceCategory.ADVENTURE, title: 'Phewa Paragliding', location: 'Pokhara, Nepal', departures: [openDeparture('d1')] }),
        makeProduct({ id: 'full', category: ServiceCategory.ADVENTURE, title: 'Pokhara Zipline', location: 'Pokhara, Nepal', departures: [openDeparture('d2', 10)] }),
        makeProduct({ id: 'ebc', title: 'EBC Trek', departures: [openDeparture('d3')] }),
      ]);

      const result = await service.getBySlug('pokhara-flight');

      // The sold-out zipline is left out; paragliding in Pokhara leads.
      expect(result.crossSells.map((c) => c.id)).toEqual(['para', 'ebc']);
      expect(result.crossSells[0]).toMatchObject({ bundleReason: 'same_area', bundleArea: 'Pokhara' });
      expect(result.crossSells[0].departures.map((d) => d.id)).toEqual(['d1']);
    });

    it('rates the product and its recommendations with one grouped query', async () => {
      prismaPackage.findFirst.mockResolvedValue(makeProduct({ id: 'pkg-1', slug: 'ebc-trek' }));
      catalog(
        [makeProduct({ id: 'hotel-1', category: ServiceCategory.HOTEL, location: 'Kathmandu, Nepal', departures: [openDeparture('h1')] })],
        [makeProduct({ id: 'pkg-2' }), makeProduct({ id: 'pkg-3' }), makeProduct({ id: 'pkg-4' })],
      );
      prismaReview.groupBy.mockResolvedValue([
        { packageId: 'pkg-1', _avg: { rating: 5 }, _count: { _all: 2 } },
        { packageId: 'pkg-3', _avg: { rating: 4 }, _count: { _all: 1 } },
      ]);

      const result = await service.getBySlug('ebc-trek');

      expect(prismaReview.groupBy).toHaveBeenCalledTimes(1);
      expect(result.rating).toEqual({ average: 5, count: 2 });
      expect(result.crossSells[0].rating).toEqual({ average: null, count: 0 });
      expect(result.similar.map((s) => s.rating.count)).toEqual([0, 1, 0]);
    });

    it('lets real co-bookings lead the bundle, and survives the lookup failing', async () => {
      prismaPackage.findFirst.mockResolvedValue(makeProduct({ id: 'pkg-1' }));
      catalog([
        makeProduct({ id: 'safari', category: ServiceCategory.TOUR_TRAVEL, title: 'Jungle Safari', location: 'Chitwan, Nepal', departures: [openDeparture('s1')] }),
        makeProduct({ id: 'hotel', category: ServiceCategory.HOTEL, title: 'Thamel Hotel', location: 'Kathmandu, Nepal', departures: [openDeparture('h1')] }),
      ]);
      queryRaw.mockResolvedValueOnce([{ packageId: 'safari', n: 3 }]);

      const first = await service.getBySlug('ebc-trek');
      expect(first.crossSells[0]).toMatchObject({ id: 'safari', bundleReason: 'bought_together' });

      queryRaw.mockRejectedValueOnce(new Error('db down'));
      const second = await service.getBySlug('ebc-trek');
      expect(second.crossSells[0]).toMatchObject({ id: 'hotel', bundleReason: 'stay' });
    });

    it('throws NotFoundException for an unknown slug', async () => {
      prismaPackage.findFirst.mockResolvedValue(null);

      await expect(service.getBySlug('does-not-exist')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for an inactive product', async () => {
      // findFirst with isActive:true returns null for inactive products
      prismaPackage.findFirst.mockResolvedValue(null);

      await expect(service.getBySlug('hidden-product')).rejects.toThrow(NotFoundException);
    });
  });

  // ── popularBundles ────────────────────────────────────────────────────────

  describe('popularBundles', () => {
    it('builds a same-area combo around a transport anchor', async () => {
      catalog([
        makeProduct({ id: 'para', category: ServiceCategory.ADVENTURE, title: 'Phewa Paragliding', location: 'Pokhara, Nepal', departures: [openDeparture('d1')] }),
        makeProduct({ id: 'hotel', category: ServiceCategory.HOTEL, title: 'Lakeside Hotel', location: 'Pokhara, Nepal', departures: [openDeparture('d2')] }),
        makeProduct({ id: 'far', category: ServiceCategory.SPIRITUAL_CULTURAL, title: 'Lumbini Tour', location: 'Lumbini, Nepal', departures: [openDeparture('d3')] }),
        makeProduct({ id: 'bus', category: ServiceCategory.BUS, title: 'Tourist Bus', location: 'Kathmandu to Pokhara', departures: [openDeparture('d4')] }),
      ]);

      const bundles = await service.popularBundles();

      expect(bundles).toHaveLength(1);
      expect(bundles[0].area).toBe('Pokhara');
      expect(bundles[0].items.map((i) => i.id)).toEqual(['bus', 'para', 'hotel']);
      expect(bundles[0].items[0].rating).toEqual({ average: null, count: 0 });
    });

    it('returns nothing when no area has a coherent combo', async () => {
      catalog([
        makeProduct({ id: 'far', category: ServiceCategory.SPIRITUAL_CULTURAL, title: 'Lumbini Tour', location: 'Lumbini, Nepal', departures: [openDeparture('d3')] }),
      ]);

      await expect(service.popularBundles()).resolves.toEqual([]);
    });
  });
});
