import { Test } from '@nestjs/testing';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ServiceCategory, Currency } from '@prisma/client';
import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';
import { CacheInvalidationService } from '../common/cache-invalidation.service';

describe('ProductsService', () => {
  let service: ProductsService;
  let prismaSupplier: { findUnique: jest.Mock };
  let prismaPackage: { findUnique: jest.Mock; findMany: jest.Mock; create: jest.Mock; update: jest.Mock };
  let prismaDeparture: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock; delete: jest.Mock };
  let invalidateCatalog: jest.Mock;

  const supplier = {
    id: 'sup-1',
    name: 'Cliff Nepal Adventure',
    slug: 'cliff-nepal-adventure',
    commissionPercent: 15,
  };

  const baseProduct = {
    id: 'pkg-1',
    supplierId: 'sup-1',
    title: 'EBC Trek',
    slug: 'ebc-trek',
    category: ServiceCategory.TREKKING,
    description: 'A long description here',
    location: 'Khumbu',
    latitude: null,
    longitude: null,
    durationDays: 14,
    priceAmount: 8_500_000,
    priceCurrency: Currency.NPR,
    maxGroupSize: 12,
    images: [],
    highlights: [],
    isActive: true,
    commissionPercent: null, // inherits from supplier
    createdAt: new Date(),
    updatedAt: new Date(),
    supplier,
  };

  const createDto = {
    supplierId: 'sup-1',
    title: 'EBC Trek',
    category: ServiceCategory.TREKKING,
    description: 'A long description here',
    location: 'Khumbu',
    durationDays: 14,
    priceAmount: 8_500_000,
    maxGroupSize: 12,
    images: [],
    highlights: [],
  };

  beforeEach(async () => {
    prismaSupplier = { findUnique: jest.fn() };
    prismaPackage = {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };

    prismaDeparture = { findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() };
    invalidateCatalog = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: PrismaService,
          useValue: { supplier: prismaSupplier, tourPackage: prismaPackage, departure: prismaDeparture },
        },
        { provide: CacheInvalidationService, useValue: { invalidateCatalog } },
      ],
    }).compile();

    service = module.get(ProductsService);
  });

  afterEach(() => jest.clearAllMocks());

  // ── create ────────────────────────────────────────────────────────────────

  describe('create', () => {
    it('creates a product linked to an existing supplier', async () => {
      prismaSupplier.findUnique.mockResolvedValue(supplier);
      prismaPackage.findUnique.mockResolvedValue(null); // slug not taken
      prismaPackage.create.mockResolvedValue(baseProduct);

      const result = await service.create(createDto);

      expect(prismaPackage.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ supplierId: 'sup-1', slug: 'ebc-trek' }),
        }),
      );
      expect(result.supplierId).toBe('sup-1');
    });

    it('keeps the international (USD) price on new products', async () => {
      prismaSupplier.findUnique.mockResolvedValue(supplier);
      prismaPackage.findUnique.mockResolvedValue(null);
      prismaPackage.create.mockResolvedValue(baseProduct);

      await service.create({ ...createDto, foreignPriceAmount: 120_000 });

      expect(prismaPackage.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ foreignPriceAmount: 120_000 }) }),
      );
    });

    it('throws NotFoundException when the supplier does not exist', async () => {
      prismaSupplier.findUnique.mockResolvedValue(null); // supplier not found

      await expect(service.create(createDto)).rejects.toThrow(NotFoundException);
      expect(prismaPackage.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException when the slug is already taken', async () => {
      prismaSupplier.findUnique.mockResolvedValue(supplier);
      prismaPackage.findUnique.mockResolvedValue(baseProduct); // slug taken

      await expect(service.create(createDto)).rejects.toThrow(ConflictException);
      expect(prismaPackage.create).not.toHaveBeenCalled();
    });

    it('returns effectiveCommissionPercent from supplier when product has no override', async () => {
      prismaSupplier.findUnique.mockResolvedValue(supplier);
      prismaPackage.findUnique.mockResolvedValue(null);
      prismaPackage.create.mockResolvedValue({ ...baseProduct, commissionPercent: null });

      const result = await service.create(createDto);

      expect(result.effectiveCommissionPercent).toBe(15); // supplier default
    });

    it('returns effectiveCommissionPercent from product override when set', async () => {
      prismaSupplier.findUnique.mockResolvedValue(supplier);
      prismaPackage.findUnique.mockResolvedValue(null);
      prismaPackage.create.mockResolvedValue({ ...baseProduct, commissionPercent: 20 });

      const result = await service.create({ ...createDto, commissionPercent: 20 });

      expect(result.effectiveCommissionPercent).toBe(20); // product override
    });
  });

  // ── update ────────────────────────────────────────────────────────────────

  describe('update', () => {
    it('updates a product successfully', async () => {
      prismaPackage.findUnique.mockResolvedValue(baseProduct); // findOne
      prismaPackage.update.mockResolvedValue({ ...baseProduct, durationDays: 16, supplier });

      const result = await service.update('pkg-1', { durationDays: 16 });

      expect(prismaPackage.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'pkg-1' }, data: { durationDays: 16 } }),
      );
      expect(result.durationDays).toBe(16);
    });

    it('throws NotFoundException when updating a non-existent product', async () => {
      prismaPackage.findUnique.mockResolvedValue(null);

      await expect(service.update('bad-id', { durationDays: 5 })).rejects.toThrow(NotFoundException);
    });

    it('enforces the supplier-link rule on update: throws if new supplierId is invalid', async () => {
      prismaPackage.findUnique.mockResolvedValue(baseProduct); // findOne passes
      prismaSupplier.findUnique.mockResolvedValue(null); // new supplier not found

      await expect(service.update('pkg-1', { supplierId: 'bad-sup' })).rejects.toThrow(NotFoundException);
      expect(prismaPackage.update).not.toHaveBeenCalled();
    });
  });

  // ── departures ────────────────────────────────────────────────────────────

  describe('departures', () => {
    it('refreshes the product page after adding a departure', async () => {
      prismaPackage.findUnique.mockResolvedValue(baseProduct);
      prismaDeparture.create.mockResolvedValue({ id: 'dep-1' });

      await service.addDeparture('pkg-1', { startDate: '2027-03-01', endDate: '2027-03-14', totalSlots: 12 });

      expect(invalidateCatalog).toHaveBeenCalledWith('ebc-trek');
    });

    it('rejects a departure that ends before it starts', async () => {
      prismaPackage.findUnique.mockResolvedValue(baseProduct);

      await expect(
        service.addDeparture('pkg-1', { startDate: '2027-03-14', endDate: '2027-03-01', totalSlots: 12 }),
      ).rejects.toThrow(BadRequestException);
      expect(prismaDeparture.create).not.toHaveBeenCalled();
    });

    it('keeps the USD price override on new departures', async () => {
      prismaPackage.findUnique.mockResolvedValue(baseProduct);
      prismaDeparture.create.mockResolvedValue({ id: 'dep-1' });

      await service.addDeparture('pkg-1', {
        startDate: '2027-03-01',
        endDate: '2027-03-14',
        totalSlots: 12,
        foreignPriceAmount: 99_000,
      });

      expect(prismaDeparture.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ foreignPriceAmount: 99_000 }) }),
      );
    });

    it('does not let total seats drop below seats already booked', async () => {
      prismaDeparture.findUnique.mockResolvedValue({
        id: 'dep-1',
        startDate: new Date('2027-03-01'),
        endDate: new Date('2027-03-14'),
        bookedSlots: 8,
        package: { slug: 'ebc-trek' },
      });

      await expect(service.updateDeparture('dep-1', { totalSlots: 5 })).rejects.toThrow(BadRequestException);
      expect(prismaDeparture.update).not.toHaveBeenCalled();
    });

    it('refuses to delete a departure that already has bookings', async () => {
      prismaDeparture.findUnique.mockResolvedValue({
        id: 'dep-1',
        package: { slug: 'ebc-trek' },
        _count: { bookings: 2 },
      });

      await expect(service.removeDeparture('dep-1')).rejects.toThrow(ConflictException);
      expect(prismaDeparture.delete).not.toHaveBeenCalled();
    });

    it('deletes an unbooked departure and refreshes the product page', async () => {
      prismaDeparture.findUnique.mockResolvedValue({
        id: 'dep-1',
        package: { slug: 'ebc-trek' },
        _count: { bookings: 0 },
      });
      prismaDeparture.delete.mockResolvedValue({ id: 'dep-1' });

      await service.removeDeparture('dep-1');

      expect(prismaDeparture.delete).toHaveBeenCalledWith({ where: { id: 'dep-1' } });
      expect(invalidateCatalog).toHaveBeenCalledWith('ebc-trek');
    });
  });
});
