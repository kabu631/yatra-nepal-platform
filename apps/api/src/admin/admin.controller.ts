import { Controller, Get, UseGuards } from '@nestjs/common';
import { BookingStatus, ServiceCategory, UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { ContactService } from '../contact/contact.service';

/** Bookings that count as earned revenue. */
const EARNED: BookingStatus[] = [BookingStatus.CONFIRMED, BookingStatus.COMPLETED];

const TOUR_CATEGORIES: ServiceCategory[] = [
  ServiceCategory.TREKKING,
  ServiceCategory.EXPEDITION,
  ServiceCategory.ADVENTURE,
  ServiceCategory.TOUR_PACKAGE,
  ServiceCategory.TOUR_TRAVEL,
  ServiceCategory.SPIRITUAL_CULTURAL,
];

const DAY_MS = 24 * 60 * 60 * 1000;

// Amounts are only ever summed within one currency: NPR paisa and USD cents
// can't be added together, so every money figure below is grouped by currency.
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contactService: ContactService,
  ) {}

  @Get('ping')
  ping() {
    return { message: 'Admin access confirmed' };
  }

  @Get('analytics')
  async analytics() {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1)); // 12 months incl. this one

    const [monthlyRaw, byCategory, topPackages] = await Promise.all([
      this.prisma.$queryRaw<{ month: Date; currency: string; revenue: bigint; bookings: bigint }[]>`
        SELECT
          date_trunc('month', "createdAt") AS month,
          "totalCurrency"::text            AS currency,
          SUM("totalAmount")               AS revenue,
          COUNT(*)                         AS bookings
        FROM bookings
        WHERE status IN ('CONFIRMED', 'COMPLETED')
          AND "createdAt" >= ${start}
        GROUP BY 1, 2
        ORDER BY 1
      `,

      this.prisma.$queryRaw<{ category: string; currency: string; revenue: bigint; bookings: bigint }[]>`
        SELECT
          p.category::text          AS category,
          b."totalCurrency"::text   AS currency,
          SUM(b."totalAmount")      AS revenue,
          COUNT(*)                  AS bookings
        FROM bookings b
        JOIN departures d ON d.id = b."departureId"
        JOIN tour_packages p ON p.id = d."packageId"
        WHERE b.status IN ('CONFIRMED', 'COMPLETED')
        GROUP BY 1, 2
        ORDER BY revenue DESC
      `,

      this.prisma.$queryRaw<{ id: string; title: string; category: string; currency: string; revenue: bigint; bookings: bigint }[]>`
        SELECT
          p.id, p.title,
          p.category::text          AS category,
          b."totalCurrency"::text   AS currency,
          SUM(b."totalAmount")      AS revenue,
          COUNT(*)                  AS bookings
        FROM bookings b
        JOIN departures d ON d.id = b."departureId"
        JOIN tour_packages p ON p.id = d."packageId"
        WHERE b.status IN ('CONFIRMED', 'COMPLETED')
        GROUP BY p.id, p.title, p.category, b."totalCurrency"
        ORDER BY revenue DESC
        LIMIT 30
      `,
    ]);

    return {
      from: start.toISOString().slice(0, 7),
      monthly: monthlyRaw.map((r) => ({
        month: r.month.toISOString().slice(0, 7),
        currency: r.currency,
        revenue: Number(r.revenue),
        bookings: Number(r.bookings),
      })),
      byCategory: byCategory.map((r) => ({
        category: r.category,
        currency: r.currency,
        revenue: Number(r.revenue),
        bookings: Number(r.bookings),
      })),
      topPackages: topPackages.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        currency: r.currency,
        revenue: Number(r.revenue),
        bookings: Number(r.bookings),
      })),
    };
  }

  @Get('stats')
  async stats() {
    const now = new Date();
    const last30 = new Date(now.getTime() - 30 * DAY_MS);
    const prev30 = new Date(now.getTime() - 60 * DAY_MS);

    const [
      statusCounts,
      revenueRows,
      productCounts,
      hiddenProducts,
      totalUsers,
      totalSuppliers,
      unreadMessages,
      pendingReviews,
      bookingsLast30,
      bookingsPrev30,
      recentBookings,
      nextDepartures,
    ] = await Promise.all([
      this.prisma.booking.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.booking.groupBy({
        by: ['totalCurrency'],
        where: { status: { in: EARNED } },
        _sum: { totalAmount: true, commissionAmount: true },
        _count: { _all: true },
      }),
      this.prisma.tourPackage.groupBy({ by: ['category'], where: { isActive: true }, _count: { _all: true } }),
      this.prisma.tourPackage.count({ where: { isActive: false } }),
      this.prisma.user.count(),
      this.prisma.supplier.count({ where: { isActive: true } }),
      this.prisma.contactMessage.count({ where: { isRead: false } }),
      this.prisma.review.count({ where: { status: 'PENDING' } }),
      this.prisma.booking.count({ where: { createdAt: { gte: last30 } } }),
      this.prisma.booking.count({ where: { createdAt: { gte: prev30, lt: last30 } } }),
      this.prisma.booking.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { fullName: true, email: true } },
          departure: { include: { package: { select: { title: true, category: true } } } },
        },
      }),
      this.prisma.departure.findMany({
        where: { startDate: { gte: now }, isActive: true, package: { isActive: true } },
        orderBy: { startDate: 'asc' },
        take: 6,
        select: {
          id: true,
          startDate: true,
          totalSlots: true,
          bookedSlots: true,
          package: { select: { id: true, title: true, slug: true, category: true } },
        },
      }),
    ]);

    const byStatus = Object.fromEntries(statusCounts.map((s) => [s.status, s._count._all])) as Partial<Record<BookingStatus, number>>;
    const byCategory = Object.fromEntries(productCounts.map((p) => [p.category, p._count._all])) as Partial<Record<ServiceCategory, number>>;
    const count = (c: ServiceCategory) => byCategory[c] ?? 0;

    return {
      bookings: {
        total: statusCounts.reduce((sum, s) => sum + s._count._all, 0),
        pending: (byStatus.PENDING ?? 0) + (byStatus.HELD ?? 0),
        confirmed: byStatus.CONFIRMED ?? 0,
        completed: byStatus.COMPLETED ?? 0,
        cancelled: byStatus.CANCELLED ?? 0,
        last30Days: bookingsLast30,
        previous30Days: bookingsPrev30,
      },
      revenue: revenueRows
        .map((r) => ({
          currency: r.totalCurrency,
          amount: r._sum.totalAmount ?? 0,
          commission: r._sum.commissionAmount ?? 0,
          bookings: r._count._all,
        }))
        .sort((a, b) => (a.currency === 'NPR' ? -1 : b.currency === 'NPR' ? 1 : 0)),
      products: {
        total: productCounts.reduce((sum, p) => sum + p._count._all, 0),
        tours: TOUR_CATEGORIES.reduce((sum, c) => sum + count(c), 0),
        hotels: count(ServiceCategory.HOTEL),
        buses: count(ServiceCategory.BUS),
        flights: count(ServiceCategory.FLIGHT),
        hidden: hiddenProducts,
      },
      users: totalUsers,
      suppliers: totalSuppliers,
      unreadMessages,
      pendingReviews,
      recentBookings: recentBookings.map((b) => ({
        id: b.id,
        status: b.status,
        totalAmount: b.totalAmount,
        totalCurrency: b.totalCurrency,
        createdAt: b.createdAt,
        user: b.user,
        productTitle: b.departure.package.title,
        productCategory: b.departure.package.category,
        startDate: b.departure.startDate,
      })),
      nextDepartures: nextDepartures.map((d) => ({
        id: d.id,
        startDate: d.startDate,
        totalSlots: d.totalSlots,
        bookedSlots: d.bookedSlots,
        product: d.package,
      })),
    };
  }
}
