import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertItineraryDto } from './dto/upsert-itinerary-day.dto';

@Injectable()
export class ItineraryService {
  constructor(private readonly prisma: PrismaService) {}

  private get db(): any {
    return this.prisma as any;
  }

  async listForPackage(packageId: string) {
    const pkg = await this.prisma.tourPackage.findUnique({ where: { id: packageId }, select: { id: true } });
    if (!pkg) throw new NotFoundException('Package not found');

    return this.db.itineraryDay.findMany({
      where: { packageId },
      orderBy: { dayNumber: 'asc' },
    });
  }

  async listForPackageBySlug(slug: string) {
    const pkg = await this.prisma.tourPackage.findUnique({ where: { slug }, select: { id: true } });
    if (!pkg) throw new NotFoundException('Package not found');
    return this.listForPackage(pkg.id);
  }

  async upsert(packageId: string, dto: UpsertItineraryDto) {
    const pkg = await this.prisma.tourPackage.findUnique({ where: { id: packageId }, select: { id: true } });
    if (!pkg) throw new NotFoundException('Package not found');

    return this.prisma.$transaction(async (tx: any) => {
      // Delete days no longer present
      const incomingDayNumbers = dto.days.map((d) => d.dayNumber);
      await tx.itineraryDay.deleteMany({
        where: { packageId, dayNumber: { notIn: incomingDayNumbers } },
      });

      // Upsert each day
      for (const day of dto.days) {
        await tx.itineraryDay.upsert({
          where: { packageId_dayNumber: { packageId, dayNumber: day.dayNumber } },
          create: {
            packageId,
            dayNumber:     day.dayNumber,
            title:         day.title,
            description:   day.description,
            meals:         day.meals ?? [],
            accommodation: day.accommodation ?? null,
            distance:      day.distance ?? null,
            elevation:     day.elevation ?? null,
          },
          update: {
            title:         day.title,
            description:   day.description,
            meals:         day.meals ?? [],
            accommodation: day.accommodation ?? null,
            distance:      day.distance ?? null,
            elevation:     day.elevation ?? null,
          },
        });
      }

      return tx.itineraryDay.findMany({ where: { packageId }, orderBy: { dayNumber: 'asc' } });
    });
  }

  async deleteDay(packageId: string, dayNumber: number) {
    const existing = await this.db.itineraryDay.findUnique({
      where: { packageId_dayNumber: { packageId, dayNumber } },
    });
    if (!existing) throw new NotFoundException(`Day ${dayNumber} not found`);
    await this.db.itineraryDay.delete({ where: { packageId_dayNumber: { packageId, dayNumber } } });
  }
}
