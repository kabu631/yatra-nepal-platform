import { Test } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { PrismaService } from '../prisma/prisma.service';

describe('SuppliersService', () => {
  let service: SuppliersService;
  let prismaSupplier: { findUnique: jest.Mock; findMany: jest.Mock; create: jest.Mock; update: jest.Mock };

  const baseSupplier = {
    id: 'sup-1',
    name: 'Cliff Nepal Adventure',
    slug: 'cliff-nepal-adventure',
    email: 'info@cliffnepal.com',
    phone: null,
    description: null,
    commissionPercent: 15,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prismaSupplier = {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        SuppliersService,
        { provide: PrismaService, useValue: { supplier: prismaSupplier } },
      ],
    }).compile();

    service = module.get(SuppliersService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('creates a supplier and auto-generates the slug from the name', async () => {
      prismaSupplier.findUnique.mockResolvedValue(null); // slug not taken, email not taken
      prismaSupplier.create.mockResolvedValue(baseSupplier);

      const result = await service.create({
        name: 'Cliff Nepal Adventure',
        email: 'info@cliffnepal.com',
        commissionPercent: 15,
      });

      expect(prismaSupplier.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ slug: 'cliff-nepal-adventure' }) }),
      );
      expect(result.slug).toBe('cliff-nepal-adventure');
    });

    it('accepts an explicit slug instead of auto-generating', async () => {
      prismaSupplier.findUnique.mockResolvedValue(null);
      prismaSupplier.create.mockResolvedValue({ ...baseSupplier, slug: 'my-custom-slug' });

      await service.create({ name: 'Cliff Nepal', slug: 'my-custom-slug', email: 'x@x.com', commissionPercent: 10 });

      expect(prismaSupplier.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ slug: 'my-custom-slug' }) }),
      );
    });

    it('throws ConflictException when the slug is already taken', async () => {
      prismaSupplier.findUnique.mockResolvedValueOnce(baseSupplier); // slug taken

      await expect(
        service.create({ name: 'Cliff Nepal Adventure', email: 'other@x.com', commissionPercent: 10 }),
      ).rejects.toThrow(ConflictException);

      expect(prismaSupplier.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('updates supplier fields', async () => {
      prismaSupplier.findUnique.mockResolvedValue(baseSupplier); // findOne check
      prismaSupplier.update.mockResolvedValue({ ...baseSupplier, commissionPercent: 20 });

      const result = await service.update('sup-1', { commissionPercent: 20 });

      expect(prismaSupplier.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'sup-1' }, data: { commissionPercent: 20 } }),
      );
      expect(result.commissionPercent).toBe(20);
    });

    it('throws NotFoundException for a non-existent supplier', async () => {
      prismaSupplier.findUnique.mockResolvedValue(null);

      await expect(service.update('bad-id', { commissionPercent: 10 })).rejects.toThrow(NotFoundException);
    });
  });
});
