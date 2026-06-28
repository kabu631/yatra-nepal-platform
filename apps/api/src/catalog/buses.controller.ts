import { Controller, Get, Query } from '@nestjs/common';
import { BusMockAdapter, BusSearchCriteria, BusOption } from './adapters/bus-mock.adapter';
import { BusSearchDto } from './dto/bus-search.dto';
import { PrismaService } from '../prisma/prisma.service';
import { BookingStatus } from '@prisma/client';

@Controller('catalog/buses')
export class BusesController {
  constructor(
    private readonly busAdapter: BusMockAdapter,
    private readonly prisma: PrismaService,
  ) {}

  @Get('search')
  async search(@Query() query: BusSearchDto): Promise<BusOption[]> {
    const criteria: BusSearchCriteria = {
      fromCity: query.fromCity,
      toCity: query.toCity,
      departureDate: query.departureDate,
    };

    let results = await this.busAdapter.search(criteria);

    // Apply filters
    if (query.maxPrice !== undefined) {
      results = results.filter((b) => b.priceAmount <= query.maxPrice!);
    }
    if (query.busClass) {
      const searchClass = query.busClass.toLowerCase();
      results = results.filter((b) => b.busClass.toLowerCase().includes(searchClass));
    }

    return results;
  }

  @Get('seats')
  async getSeats(@Query('departureId') departureId: string) {
    // Generate all standard seats A1 to A15 and B1 to B15
    const totalSeats: string[] = [];
    for (let i = 1; i <= 15; i++) {
      totalSeats.push(`A${i}`);
      totalSeats.push(`B${i}`);
    }

    const activeBookings = await this.prisma.booking.findMany({
      where: {
        departureId,
        status: {
          in: [
            BookingStatus.HELD,
            BookingStatus.CONFIRMED,
            BookingStatus.COMPLETED,
          ],
        },
        OR: [
          { holdExpiredAt: null },
          { holdExpiredAt: { gt: new Date() } },
        ],
      },
      include: {
        busDetails: true,
      },
    });

    // Extract all occupied seats
    const occupiedSeats = new Set<string>();
    for (const b of activeBookings) {
      if (b.busDetails && b.busDetails.seatNumbers) {
        for (const seat of b.busDetails.seatNumbers) {
          occupiedSeats.add(seat);
        }
      }
    }

    const seatsMap = totalSeats.reduce((acc, seat) => {
      acc[seat] = occupiedSeats.has(seat) ? 'occupied' : 'available';
      return acc;
    }, {} as Record<string, 'available' | 'occupied'>);

    return {
      departureId,
      seats: seatsMap,
    };
  }
}
