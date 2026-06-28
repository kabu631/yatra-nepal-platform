import { Controller, Get, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { ContactService } from '../contact/contact.service';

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
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 11, 1); // 12 months back

    const [monthlyRaw, byCategory, topPackages] = await Promise.all([
      // Monthly revenue — raw SQL for GROUP BY date_trunc
      this.prisma.$queryRaw<{ month: Date; revenue: bigint; bookings: bigint }[]>`
        SELECT
          date_trunc('month', "createdAt") AS month,
          SUM("totalAmount")               AS revenue,
          COUNT(*)                         AS bookings
        FROM bookings
        WHERE status IN ('CONFIRMED', 'COMPLETED')
          AND "createdAt" >= ${start}
        GROUP BY 1
        ORDER BY 1
      `,

      // Bookings + revenue by package category
      this.prisma.$queryRaw<{ category: string; revenue: bigint; bookings: bigint }[]>`
        SELECT
          p.category,
          SUM(b."totalAmount") AS revenue,
          COUNT(*)             AS bookings
        FROM bookings b
        JOIN departures d ON d.id = b."departureId"
        JOIN tour_packages p ON p.id = d."packageId"
        WHERE b.status IN ('CONFIRMED', 'COMPLETED')
        GROUP BY p.category
        ORDER BY revenue DESC
      `,

      // Top 10 packages by revenue
      this.prisma.$queryRaw<{ id: string; title: string; category: string; revenue: bigint; bookings: bigint }[]>`
        SELECT
          p.id, p.title, p.category,
          SUM(b."totalAmount") AS revenue,
          COUNT(*)             AS bookings
        FROM bookings b
        JOIN departures d ON d.id = b."departureId"
        JOIN tour_packages p ON p.id = d."packageId"
        WHERE b.status IN ('CONFIRMED', 'COMPLETED')
        GROUP BY p.id, p.title, p.category
        ORDER BY revenue DESC
        LIMIT 10
      `,
    ]);

    return {
      monthly: monthlyRaw.map((r) => ({
        month:    r.month.toISOString().slice(0, 7),
        revenue:  Number(r.revenue),
        bookings: Number(r.bookings),
      })),
      byCategory: byCategory.map((r) => ({
        category: r.category,
        revenue:  Number(r.revenue),
        bookings: Number(r.bookings),
      })),
      topPackages: topPackages.map((r) => ({
        id:       r.id,
        title:    r.title,
        category: r.category,
        revenue:  Number(r.revenue),
        bookings: Number(r.bookings),
      })),
    };
  }

  @Get('stats')
  async stats() {
    const [
      totalBookings, pendingBookings, confirmedBookings, completedBookings, cancelledBookings,
      revenueAgg,
      totalProducts, tourCount, hotelCount, busCount,
      totalUsers, totalSuppliers, unreadMessages,
      recentBookings,
    ] = await Promise.all([
      this.prisma.booking.count(),
      this.prisma.booking.count({ where: { status: 'PENDING' } }),
      this.prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      this.prisma.booking.count({ where: { status: 'COMPLETED' } }),
      this.prisma.booking.count({ where: { status: 'CANCELLED' } }),
      this.prisma.booking.aggregate({
        where: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
        _sum: { totalAmount: true, commissionAmount: true },
      }),
      this.prisma.tourPackage.count({ where: { isActive: true } }),
      this.prisma.tourPackage.count({ where: { isActive: true, category: { in: ['TREKKING', 'EXPEDITION', 'ADVENTURE', 'TOUR_PACKAGE', 'TOUR_TRAVEL', 'SPIRITUAL_CULTURAL'] } } }),
      this.prisma.tourPackage.count({ where: { isActive: true, category: 'HOTEL' } }),
      this.prisma.tourPackage.count({ where: { isActive: true, category: 'BUS' } }),
      this.prisma.user.count(),
      this.prisma.supplier.count({ where: { isActive: true } }),
      this.prisma.contactMessage.count({ where: { isRead: false } }),
      this.prisma.booking.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          user:      { select: { fullName: true, email: true } },
          departure: { include: { package: { select: { title: true, category: true } } } },
        },
      }),
    ]);

    return {
      bookings: {
        total: totalBookings,
        pending: pendingBookings,
        confirmed: confirmedBookings,
        completed: completedBookings,
        cancelled: cancelledBookings,
      },
      revenue: revenueAgg._sum.totalAmount ?? 0,
      commission: revenueAgg._sum.commissionAmount ?? 0,
      products: { total: totalProducts, tours: tourCount, hotels: hotelCount, buses: busCount },
      users: totalUsers,
      suppliers: totalSuppliers,
      unreadMessages,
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
    };
  }
}
