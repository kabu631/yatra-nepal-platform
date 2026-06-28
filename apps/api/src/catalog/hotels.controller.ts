import { Controller, Get, Query } from '@nestjs/common';
import { HotelMockAdapter, HotelSearchCriteria, HotelOption } from './adapters/hotel-mock.adapter';
import { HotelSearchDto } from './dto/hotel-search.dto';

@Controller('catalog/hotels')
export class HotelsController {
  constructor(private readonly hotelAdapter: HotelMockAdapter) {}

  @Get('search')
  async search(@Query() query: HotelSearchDto): Promise<HotelOption[]> {
    const criteria: HotelSearchCriteria = {
      location: query.location,
      checkIn: query.checkIn,
      checkOut: query.checkOut,
      rooms: query.rooms ?? 1,
      guests: query.guests ?? 1,
    };

    let results = await this.hotelAdapter.search(criteria);

    // Apply filters
    if (query.maxPrice !== undefined) {
      results = results.filter((h) => h.priceAmount <= query.maxPrice!);
    }
    if (query.starRating !== undefined) {
      results = results.filter((h) => h.starRating === query.starRating!);
    }
    if (query.freeCancellation !== undefined) {
      results = results.filter((h) => h.freeCancellation === query.freeCancellation);
    }

    // Apply sorting
    if (query.sortBy) {
      const order = query.sortOrder === 'desc' ? -1 : 1;
      results.sort((a, b) => {
        if (query.sortBy === 'price') {
          return (a.priceAmount - b.priceAmount) * order;
        }
        if (query.sortBy === 'star_rating') {
          return (a.starRating - b.starRating) * order;
        }
        return 0;
      });
    }

    return results;
  }
}
