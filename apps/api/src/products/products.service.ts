import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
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

/** Departures run forwards in time: the end date can't be before the start. */
function assertDateOrder(start: string | Date, end: string | Date) {
  if (new Date(end).getTime() < new Date(start).getTime()) {
    throw new BadRequestException('The end date must be on or after the start date.');
  }
}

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
        foreignPriceAmount: dto.foreignPriceAmount ?? null,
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
      include: {
        supplier: SUPPLIER_SELECT,
        // Upcoming dates only — past departures can't be booked.
        _count: { select: { departures: { where: { startDate: { gte: new Date() } } } } },
      },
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
    const product = await this.findOne(productId); // ensures product exists
    assertDateOrder(dto.startDate, dto.endDate);
    const departure = await this.prisma.departure.create({
      data: {
        packageId: productId,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        totalSlots: dto.totalSlots,
        bookedSlots: 0,
        priceAmount: dto.priceAmount ?? null,
        priceCurrency: dto.priceCurrency ?? Currency.NPR,
        foreignPriceAmount: dto.foreignPriceAmount ?? null,
      },
    });
    // Product pages show departure dates, so refresh them straight away.
    await this.cacheInvalidation.invalidateCatalog(product.slug);
    return departure;
  }

  listDepartures(productId: string) {
    return this.prisma.departure.findMany({
      where: { packageId: productId },
      orderBy: { startDate: 'asc' },
    });
  }

  async updateDeparture(departureId: string, dto: UpdateDepartureDto) {
    const departure = await this.prisma.departure.findUnique({
      where: { id: departureId },
      include: { package: { select: { slug: true } } },
    });
    if (!departure) throw new NotFoundException(`Departure ${departureId} not found`);
    assertDateOrder(dto.startDate ?? departure.startDate, dto.endDate ?? departure.endDate);
    if (dto.totalSlots !== undefined && dto.totalSlots < departure.bookedSlots) {
      throw new BadRequestException(
        `${departure.bookedSlots} seats are already booked — total seats can't go below that.`,
      );
    }
    const updated = await this.prisma.departure.update({
      where: { id: departureId },
      data: {
        ...(dto.startDate ? { startDate: new Date(dto.startDate) } : {}),
        ...(dto.endDate ? { endDate: new Date(dto.endDate) } : {}),
        ...(dto.totalSlots !== undefined ? { totalSlots: dto.totalSlots } : {}),
        ...(dto.priceAmount !== undefined ? { priceAmount: dto.priceAmount } : {}),
        ...(dto.priceCurrency ? { priceCurrency: dto.priceCurrency } : {}),
        ...(dto.foreignPriceAmount !== undefined ? { foreignPriceAmount: dto.foreignPriceAmount } : {}),
      },
    });
    await this.cacheInvalidation.invalidateCatalog(departure.package.slug);
    return updated;
  }

  async removeDeparture(departureId: string) {
    const departure = await this.prisma.departure.findUnique({
      where: { id: departureId },
      include: { package: { select: { slug: true } }, _count: { select: { bookings: true } } },
    });
    if (!departure) throw new NotFoundException(`Departure ${departureId} not found`);
    // Bookings keep a reference to their departure, so a booked date can't be erased.
    if (departure._count.bookings > 0) {
      throw new ConflictException('This departure already has bookings — edit its seats instead of deleting it.');
    }
    const removed = await this.prisma.departure.delete({ where: { id: departureId } });
    await this.cacheInvalidation.invalidateCatalog(departure.package.slug);
    return removed;
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  private withEffectiveCommission<T extends { commissionPercent: number | null; supplier: { commissionPercent: number } }>(product: T) {
    return {
      ...product,
      effectiveCommissionPercent: product.commissionPercent ?? product.supplier.commissionPercent,
    };
  }
}
