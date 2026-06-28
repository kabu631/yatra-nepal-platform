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

  const makeProduct = (overrides: Partial<{ id: string; category: ServiceCategory; priceAmount: number; slug: string }> = {}) => ({
    id: overrides.id ?? 'pkg-1',
    title: 'EBC Trek',
    slug: overrides.slug ?? 'ebc-trek',
    category: overrides.category ?? ServiceCategory.TREKKING,
    location: 'Khumbu, Nepal',
    durationDays: 14,
    priceAmount: overrides.priceAmount ?? 8_500_000,
    priceCurrency: Currency.NPR,
    maxGroupSize: 12,
    images: [],
    highlights: [],
    supplier: { name: 'Cliff Nepal', slug: 'cliff-nepal-adventure' },
    departures: [],
  });

  beforeEach(async () => {
    prismaPackage = { count: jest.fn(), findMany: jest.fn(), findFirst: jest.fn() };
    prismaPackage.findMany.mockResolvedValue([]);

    const module = await Test.createTestingModule({
      providers: [
        CatalogService,
        { provide: PrismaService, useValue: { tourPackage: prismaPackage } },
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
});
