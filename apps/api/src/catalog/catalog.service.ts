import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ServiceCategory } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';

// Fields shown in list view — commission never exposed to public
const LIST_SELECT = {
  id: true,
  title: true,
  slug: true,
  category: true,
  location: true,
  durationDays: true,
  priceAmount: true,
  priceCurrency: true,
  foreignPriceAmount: true,
  permitFeePerDayAmount: true,
  maxGroupSize: true,
  images: true,
  highlights: true,
  supplier: { select: { name: true, slug: true } },
  // Only the next upcoming departure shown on cards
  departures: {
    where: { isActive: true },
    orderBy: { startDate: 'asc' } as Prisma.DepartureOrderByWithRelationInput,
    take: 1,
    select: {
      id: true,
      startDate: true,
      endDate: true,
      totalSlots: true,
      bookedSlots: true,
      priceAmount: true,
      priceCurrency: true,
      foreignPriceAmount: true,
    },
  },
} as const;

const DETAIL_SELECT = {
  id: true,
  title: true,
  slug: true,
  category: true,
  description: true,
  location: true,
  latitude: true,
  longitude: true,
  durationDays: true,
  priceAmount: true,
  priceCurrency: true,
  foreignPriceAmount: true,
  permitFeePerDayAmount: true,
  maxGroupSize: true,
  images: true,
  highlights: true,
  supplier: { select: { name: true, slug: true, phone: true } },
  departures: {
    where: { isActive: true },
    orderBy: { startDate: 'asc' } as Prisma.DepartureOrderByWithRelationInput,
    select: {
      id: true,
      startDate: true,
      endDate: true,
      totalSlots: true,
      bookedSlots: true,
      priceAmount: true,
      priceCurrency: true,
      foreignPriceAmount: true,
    },
  },
} as const;

// Shared select shape for cross-sells and similar recommendations
const RECOMMEND_SELECT = {
  id: true,
  title: true,
  slug: true,
  category: true,
  location: true,
  durationDays: true,
  priceAmount: true,
  priceCurrency: true,
  foreignPriceAmount: true,
  permitFeePerDayAmount: true,
  maxGroupSize: true,
  images: true,
  highlights: true,
  supplier: { select: { name: true, slug: true } },
  departures: {
    where: { isActive: true },
    orderBy: { startDate: 'asc' } as Prisma.DepartureOrderByWithRelationInput,
    take: 1,
    select: {
      id: true,
      startDate: true,
      endDate: true,
      totalSlots: true,
      bookedSlots: true,
      priceAmount: true,
      priceCurrency: true,
      foreignPriceAmount: true,
    },
  },
} as const;

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: CatalogQueryDto) {
    const { q, category, location, minPrice, maxPrice, minDays, maxDays, departureFrom, departureTo, sort = 'newest', page = 1, limit = 12 } = query;

    const ORDER_BY: Record<string, Prisma.TourPackageOrderByWithRelationInput> = {
      newest:       { createdAt:   'desc' },
      price_asc:    { priceAmount: 'asc'  },
      price_desc:   { priceAmount: 'desc' },
      duration_asc: { durationDays: 'asc' },
      duration_desc:{ durationDays: 'desc' },
    };

    const where: Prisma.TourPackageWhereInput = {
      isActive: true,
      ...(q
        ? {
            OR: [
              { title:       { contains: q, mode: Prisma.QueryMode.insensitive } },
              { description: { contains: q, mode: Prisma.QueryMode.insensitive } },
              { location:    { contains: q, mode: Prisma.QueryMode.insensitive } },
            ],
          }
        : {}),
      ...(category ? { category } : {}),
      ...(location
        ? { location: { contains: location, mode: Prisma.QueryMode.insensitive } }
        : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? {
            priceAmount: {
              ...(minPrice !== undefined ? { gte: minPrice } : {}),
              ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
            },
          }
        : {}),
      ...(minDays !== undefined || maxDays !== undefined
        ? {
            durationDays: {
              ...(minDays !== undefined ? { gte: minDays } : {}),
              ...(maxDays !== undefined ? { lte: maxDays } : {}),
            },
          }
        : {}),
      ...(departureFrom !== undefined || departureTo !== undefined
        ? {
            departures: {
              some: {
                isActive: true,
                startDate: {
                  ...(departureFrom ? { gte: new Date(departureFrom) } : {}),
                  ...(departureTo   ? { lte: new Date(departureTo)   } : {}),
                },
              },
            },
          }
        : {}),
    };

    const [total, data] = await Promise.all([
      this.prisma.tourPackage.count({ where }),
      this.prisma.tourPackage.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: ORDER_BY[sort] ?? ORDER_BY.newest,
        select: LIST_SELECT,
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getBySlug(slug: string) {
    const product = await this.prisma.tourPackage.findFirst({
      where: { slug, isActive: true },
      select: DETAIL_SELECT,
    });
    if (!product) throw new NotFoundException(`Product "${slug}" not found`);

    // Any experiential (non-transport, non-accommodation) category gets cross-sells
    const experientialCategories: ServiceCategory[] = [
      ServiceCategory.TREKKING,
      ServiceCategory.EXPEDITION,
      ServiceCategory.TOUR_PACKAGE,
      ServiceCategory.SPIRITUAL_CULTURAL,
      ServiceCategory.ADVENTURE,
      ServiceCategory.TOUR_TRAVEL,
    ];
    const isExperiential = experientialCategories.includes(product.category);

    // Cross-sell candidates: hotel, bus, adventure (not on adventure pages to avoid self-reference)
    const crossSellCategories: ServiceCategory[] = [
      ServiceCategory.HOTEL,
      ServiceCategory.BUS,
      ...(product.category !== ServiceCategory.ADVENTURE ? [ServiceCategory.ADVENTURE] : []),
    ];

    let crossSells: any[] = [];
    if (isExperiential) {
      crossSells = await this.prisma.tourPackage.findMany({
        where: { isActive: true, category: { in: crossSellCategories } },
        select: RECOMMEND_SELECT,
        take: 3,
      });
    }

    // Similar: same category first; fall back to any experiential category if sparse
    let similar = await this.prisma.tourPackage.findMany({
      where: { isActive: true, slug: { not: slug }, category: product.category },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: RECOMMEND_SELECT,
    });

    if (similar.length < 3) {
      // Pad with products from other experiential categories
      const existingIds = [product.id, ...similar.map((s) => s.id)];
      const otherExperiential = experientialCategories.filter((c) => c !== product.category);
      const extras = await this.prisma.tourPackage.findMany({
        where: {
          isActive: true,
          id: { notIn: existingIds },
          category: { in: otherExperiential },
        },
        orderBy: { createdAt: 'desc' },
        take: 6 - similar.length,
        select: RECOMMEND_SELECT,
      });
      similar = [...similar, ...extras];
    }

    return {
      ...product,
      crossSells,
      similar,
    };
  }
}
