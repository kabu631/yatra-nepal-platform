import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Currency } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/utils/slugify';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateDepartureDto } from './dto/create-departure.dto';
import { UpdateDepartureDto } from './dto/update-departure.dto';

import { CacheInvalidationService } from '../common/cache-invalidation.service';

// Supplier fields included on every product response so callers can compute
// effectiveCommission = product.commissionPercent ?? supplier.commissionPercent
const SUPPLIER_SELECT = { select: { id: true, name: true, slug: true, commissionPercent: true } };

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  async create(dto: CreateProductDto) {
    // Enforce supplier-link rule
    const supplier = await this.prisma.supplier.findUnique({ where: { id: dto.supplierId } });
    if (!supplier) throw new NotFoundException(`Supplier "${dto.supplierId}" not found`);

    const slug = dto.slug ?? slugify(dto.title);
    const taken = await this.prisma.tourPackage.findUnique({ where: { slug } });
    if (taken) throw new ConflictException(`Slug "${slug}" is already taken`);

    const product = await this.prisma.tourPackage.create({
      data: {
        supplierId: dto.supplierId,
        title: dto.title,
        slug,
        category: dto.category,
        description: dto.description,
        location: dto.location,
        latitude: dto.latitude,
        longitude: dto.longitude,
        durationDays: dto.durationDays,
        priceAmount: dto.priceAmount,
        priceCurrency: dto.priceCurrency ?? Currency.NPR,
        maxGroupSize: dto.maxGroupSize,
        images: dto.images,
        highlights: dto.highlights,
        permitFeePerDayAmount: dto.permitFeePerDayAmount ?? null,
        commissionPercent: dto.commissionPercent ?? null,
      },
      include: { supplier: SUPPLIER_SELECT },
    });

    await this.cacheInvalidation.invalidateCatalog(product.slug);
    return this.withEffectiveCommission(product);
  }

  async findAll(includeInactive = false) {
    const products = await this.prisma.tourPackage.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: { createdAt: 'desc' },
      include: { supplier: SUPPLIER_SELECT },
    });
    return products.map((p) => this.withEffectiveCommission(p));
  }

  async findOne(id: string) {
    const product = await this.prisma.tourPackage.findUnique({
      where: { id },
      include: {
        supplier: SUPPLIER_SELECT,
        departures: { orderBy: { startDate: 'asc' } },
      },
    });
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return this.withEffectiveCommission(product);
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findOne(id);

    if (dto.supplierId) {
      const supplier = await this.prisma.supplier.findUnique({ where: { id: dto.supplierId } });
      if (!supplier) throw new NotFoundException(`Supplier "${dto.supplierId}" not found`);
    }

    const product = await this.prisma.tourPackage.update({
      where: { id },
      data: dto,
      include: { supplier: SUPPLIER_SELECT },
    });
    await this.cacheInvalidation.invalidateCatalog(product.slug);
    return this.withEffectiveCommission(product);
  }

  async remove(id: string) {
    const existing = await this.findOne(id);
    const updated = await this.prisma.tourPackage.update({ where: { id }, data: { isActive: false } });
    await this.cacheInvalidation.invalidateCatalog(existing.slug);
    return updated;
  }

  // ── Departures ───────────────────────────────────────────────────────────

  async addDeparture(productId: string, dto: CreateDepartureDto) {
    await this.findOne(productId); // ensures product exists
    return this.prisma.departure.create({
      data: {
        packageId: productId,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        totalSlots: dto.totalSlots,
        bookedSlots: 0,
        priceAmount: dto.priceAmount ?? null,
        priceCurrency: dto.priceCurrency ?? Currency.NPR,
      },
    });
  }

  listDepartures(productId: string) {
    return this.prisma.departure.findMany({
      where: { packageId: productId },
      orderBy: { startDate: 'asc' },
    });
  }

  async updateDeparture(departureId: string, dto: UpdateDepartureDto) {
    const departure = await this.prisma.departure.findUnique({ where: { id: departureId } });
    if (!departure) throw new NotFoundException(`Departure ${departureId} not found`);
    return this.prisma.departure.update({
      where: { id: departureId },
      data: {
        ...(dto.startDate ? { startDate: new Date(dto.startDate) } : {}),
        ...(dto.endDate ? { endDate: new Date(dto.endDate) } : {}),
        ...(dto.totalSlots !== undefined ? { totalSlots: dto.totalSlots } : {}),
        ...(dto.priceAmount !== undefined ? { priceAmount: dto.priceAmount } : {}),
        ...(dto.priceCurrency ? { priceCurrency: dto.priceCurrency } : {}),
      },
    });
  }

  async removeDeparture(departureId: string) {
    const departure = await this.prisma.departure.findUnique({ where: { id: departureId } });
    if (!departure) throw new NotFoundException(`Departure ${departureId} not found`);
    return this.prisma.departure.delete({ where: { id: departureId } });
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  private withEffectiveCommission<T extends { commissionPercent: number | null; supplier: { commissionPercent: number } }>(product: T) {
    return {
      ...product,
      effectiveCommissionPercent: product.commissionPercent ?? product.supplier.commissionPercent,
    };
  }
}
