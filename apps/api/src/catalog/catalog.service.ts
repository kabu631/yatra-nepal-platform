import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, ReviewStatus, ServiceCategory } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { BundleReason, isTransport, primaryAreaName, rankBundleCandidates } from './bundles';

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
  updatedAt: true,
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
  updatedAt: true,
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
  updatedAt: true,
} as const;

// Departures a customer can still book: active and not yet started. The booking
// service rejects past start dates, so listing them would advertise dead inventory
// (e.g. a full departure from last month showing a trip as "Sold out").
function upcomingDepartures(take?: number) {
  return {
    where: { isActive: true, startDate: { gte: new Date() } },
    orderBy: { startDate: 'asc' } as Prisma.DepartureOrderByWithRelationInput,
    ...(take !== undefined ? { take } : {}),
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
  };
}

export interface ProductRating {
  average: number | null; // 1–5, one decimal; null when there are no approved reviews
  count: number;
}

const NO_RATING: ProductRating = { average: null, count: 0 };

@Injectable()
export class CatalogService {
  private readonly logger = new Logger(CatalogService.name);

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
        select: { ...LIST_SELECT, departures: upcomingDepartures(1) },
      }),
    ]);

    const ratings = await this.ratingsFor(data.map((p) => p.id));

    return {
      data: data.map((p) => ({ ...p, rating: ratings.get(p.id) ?? NO_RATING })),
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
      select: { ...DETAIL_SELECT, departures: upcomingDepartures() },
    });
    if (!product) throw new NotFoundException(`Product "${slug}" not found`);

    const experientialCategories: ServiceCategory[] = [
      ServiceCategory.TREKKING,
      ServiceCategory.EXPEDITION,
      ServiceCategory.TOUR_PACKAGE,
      ServiceCategory.SPIRITUAL_CULTURAL,
      ServiceCategory.ADVENTURE,
      ServiceCategory.TOUR_TRAVEL,
    ];

    const recommendSelect = { ...RECOMMEND_SELECT, departures: upcomingDepartures(1) };

    // Similar: same category first; fall back to any experiential category if sparse
    const [pool, coBookings, sameCategory] = await Promise.all([
      this.bookablePool(product.id),
      this.coBookingCounts(product.id),
      this.prisma.tourPackage.findMany({
        where: { isActive: true, slug: { not: slug }, category: product.category },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: recommendSelect,
      }),
    ]);

    // "Frequently booked together": bookable add-ons ranked by co-bookings, trip area
    // and category fit. The checkout offers exactly these as one-payment add-ons.
    const crossSells = rankBundleCandidates(product, pool, coBookings, 4).map(({ item, reason, area }) => ({
      ...item,
      bundleReason: reason,
      bundleArea: area,
    }));

    let similar = sameCategory;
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
        select: recommendSelect,
      });
      similar = [...similar, ...extras];
    }

    const ratings = await this.ratingsFor([product.id, ...crossSells.map((p) => p.id), ...similar.map((p) => p.id)]);
    const rated = <T extends { id: string }>(p: T) => ({ ...p, rating: ratings.get(p.id) ?? NO_RATING });

    return {
      ...rated(product),
      crossSells: crossSells.map(rated),
      similar: similar.map(rated),
    };
  }

  /**
   * Ready-made combos for the home page: an anchor product (transport first,
   * since "fly in, then do things" is the natural trip shape) plus its two best
   * same-area partners. Each area and each product appears at most once.
   */
  async popularBundles(limit = 3) {
    const pool = await this.bookablePool();
    // Stable sort: transport first, otherwise newest first (the pool's order).
    const anchors = [...pool].sort((a, b) => Number(isTransport(b)) - Number(isTransport(a))).slice(0, 12);
    const coBookings = await Promise.all(anchors.map((a) => this.coBookingCounts(a.id)));

    const usedAreas = new Set<string>();
    const usedIds = new Set<string>();
    const bundles: Array<{
      area: string;
      items: Array<(typeof pool)[number] & { bundleReason?: BundleReason; bundleArea?: string | null }>;
    }> = [];

    anchors.forEach((anchor, i) => {
      if (bundles.length >= limit || usedIds.has(anchor.id)) return;
      const area = primaryAreaName(anchor);
      if (!area || usedAreas.has(area)) return;

      // Rank exactly as the product page does (same pool, same top four), so a
      // combo's partners are always add-ons the anchor's checkout can offer.
      const partners = rankBundleCandidates(anchor, pool, coBookings[i], 4)
        .filter((r) => r.reason !== 'popular' && !usedIds.has(r.item.id)) // a combo must hang together geographically
        .slice(0, 2);
      if (partners.length < 2) return;

      usedAreas.add(area);
      usedIds.add(anchor.id);
      partners.forEach((r) => usedIds.add(r.item.id));
      bundles.push({
        area,
        items: [anchor, ...partners.map((r) => ({ ...r.item, bundleReason: r.reason, bundleArea: r.area }))],
      });
    });

    const ratings = await this.ratingsFor(bundles.flatMap((b) => b.items.map((item) => item.id)));
    return bundles.map((b) => ({
      ...b,
      items: b.items.map((item) => ({ ...item, rating: ratings.get(item.id) ?? NO_RATING })),
    }));
  }

  /**
   * Active products a traveller could add to a booking right now: at least one
   * upcoming departure with free space. Departures are trimmed to those with
   * space so the checkout can offer them directly.
   */
  private async bookablePool(excludeId?: string) {
    const rows = await this.prisma.tourPackage.findMany({
      where: {
        isActive: true,
        ...(excludeId ? { id: { not: excludeId } } : {}),
        departures: { some: { isActive: true, startDate: { gte: new Date() } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 300,
      select: { ...RECOMMEND_SELECT, departures: upcomingDepartures(6) },
    });
    return rows
      .map((p) => ({ ...p, departures: p.departures.filter((d) => d.bookedSlots < d.totalSlots) }))
      .filter((p) => p.departures.length > 0);
  }

  /**
   * How many travellers booked each other product within 30 days of booking
   * this one (confirmed or completed bookings only). Add-on bookings count too,
   * since they belong to the same traveller at the same time.
   */
  private async coBookingCounts(packageId: string): Promise<Map<string, number>> {
    try {
      const rows = await this.prisma.$queryRaw<Array<{ packageId: string; n: number }>>`
        SELECT other."packageId" AS "packageId", COUNT(DISTINCT other."userId")::int AS n
        FROM bookings b
        JOIN bookings other
          ON other."userId" = b."userId"
         AND other."packageId" <> b."packageId"
         AND other."createdAt" BETWEEN b."createdAt" - INTERVAL '30 days' AND b."createdAt" + INTERVAL '30 days'
        WHERE b."packageId" = ${packageId}
          AND b.status IN ('CONFIRMED', 'COMPLETED')
          AND other.status IN ('CONFIRMED', 'COMPLETED')
        GROUP BY other."packageId"
        ORDER BY n DESC
        LIMIT 50`;
      return new Map(rows.map((r) => [r.packageId, Number(r.n)]));
    } catch (err) {
      // Recommendations still work from area and category rules without this signal.
      this.logger.warn(`Co-booking lookup failed: ${(err as Error).message}`);
      return new Map();
    }
  }

  /** Average approved-review rating and count per product, in a single grouped query. */
  private async ratingsFor(ids: string[]): Promise<Map<string, ProductRating>> {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return new Map();
    const stats = await this.prisma.review.groupBy({
      by: ['packageId'],
      where: { packageId: { in: unique }, status: ReviewStatus.APPROVED },
      _avg: { rating: true },
      _count: { _all: true },
    });
    return new Map(
      stats.map((s) => [
        s.packageId,
        {
          average: s._avg.rating != null ? Math.round(s._avg.rating * 10) / 10 : null,
          count: s._count._all,
        },
      ]),
    );
  }
}
