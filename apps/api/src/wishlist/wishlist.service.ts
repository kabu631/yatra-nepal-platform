import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const PACKAGE_SELECT = {
  id:           true,
  title:        true,
  slug:         true,
  category:     true,
  location:     true,
  durationDays: true,
  priceAmount:  true,
  priceCurrency: true,
  foreignPriceAmount: true,
  images:       true,
  departures: {
    where: { isActive: true },
    orderBy: { startDate: 'asc' as const },
    take: 1,
    select: { startDate: true, endDate: true, totalSlots: true, bookedSlots: true },
  },
} as const;

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const items = await this.prisma.wishlistItem.findMany({
      where:   { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id:        true,
        createdAt: true,
        package:   { select: PACKAGE_SELECT },
      },
    });
    return items;
  }

  async toggle(userId: string, packageId: string): Promise<{ wishlisted: boolean }> {
    const existing = await this.prisma.wishlistItem.findUnique({
      where: { userId_packageId: { userId, packageId } },
    });

    if (existing) {
      await this.prisma.wishlistItem.delete({ where: { id: existing.id } });
      return { wishlisted: false };
    } else {
      await this.prisma.wishlistItem.create({ data: { userId, packageId } });
      return { wishlisted: true };
    }
  }

  async ids(userId: string): Promise<string[]> {
    const items = await this.prisma.wishlistItem.findMany({
      where:  { userId },
      select: { packageId: true },
    });
    return items.map((i) => i.packageId);
  }
}
