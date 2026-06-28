import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ReviewStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';

const PUBLIC_SELECT = {
  id:        true,
  rating:    true,
  title:     true,
  body:      true,
  createdAt: true,
  user:      { select: { id: true, fullName: true } },
} as const;

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForPackage(packageId: string, page = 1, limit = 10) {
    const [total, data] = await Promise.all([
      this.prisma.review.count({ where: { packageId, status: ReviewStatus.APPROVED } }),
      this.prisma.review.findMany({
        where:   { packageId, status: ReviewStatus.APPROVED },
        orderBy: { createdAt: 'desc' },
        skip:    (page - 1) * limit,
        take:    limit,
        select:  PUBLIC_SELECT,
      }),
    ]);

    const agg = await this.prisma.review.aggregate({
      where: { packageId, status: ReviewStatus.APPROVED },
      _avg:  { rating: true },
      _count: true,
    });

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      avgRating: agg._avg.rating ? Math.round(agg._avg.rating * 10) / 10 : null,
    };
  }

  async create(userId: string, dto: CreateReviewDto) {
    const pkg = await this.prisma.tourPackage.findFirst({
      where: { id: dto.packageId, isActive: true },
    });
    if (!pkg) throw new NotFoundException('Package not found');

    // Only users who completed a booking for this package may review
    const completed = await this.prisma.booking.findFirst({
      where: {
        userId,
        status: 'COMPLETED',
        departure: { packageId: dto.packageId },
      },
    });
    if (!completed) {
      throw new ForbiddenException('You can only review packages you have completed.');
    }

    const existing = await this.prisma.review.findUnique({
      where: { packageId_userId: { packageId: dto.packageId, userId } },
    });
    if (existing) throw new BadRequestException('You have already submitted a review for this package.');

    return this.prisma.review.create({
      data: {
        packageId: dto.packageId,
        userId,
        rating:    dto.rating,
        title:     dto.title,
        body:      dto.body,
        status:    ReviewStatus.PENDING,
      },
      select: { id: true, status: true, createdAt: true },
    });
  }

  // ── Admin moderation ─────────────────────────────────────────────────────

  async listPending(page = 1, limit = 20) {
    const [total, data] = await Promise.all([
      this.prisma.review.count({ where: { status: ReviewStatus.PENDING } }),
      this.prisma.review.findMany({
        where:   { status: ReviewStatus.PENDING },
        orderBy: { createdAt: 'asc' },
        skip:    (page - 1) * limit,
        take:    limit,
        select: {
          id:        true,
          rating:    true,
          title:     true,
          body:      true,
          status:    true,
          createdAt: true,
          user:      { select: { id: true, fullName: true, email: true } },
          package:   { select: { id: true, title: true, slug: true } },
        },
      }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async moderate(reviewId: string, action: 'approve' | 'reject', adminRole: UserRole) {
    if (adminRole !== UserRole.ADMIN) throw new ForbiddenException();
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new NotFoundException('Review not found');

    return this.prisma.review.update({
      where: { id: reviewId },
      data:  { status: action === 'approve' ? ReviewStatus.APPROVED : ReviewStatus.REJECTED },
      select: { id: true, status: true },
    });
  }
}
