import { Controller, Get, Query } from '@nestjs/common';
import { FlightMockAdapter, FlightSearchCriteria, FlightOption } from './adapters/flight-mock.adapter';
import { FlightSearchDto } from './dto/flight-search.dto';

@Controller('catalog/flights')
export class FlightsController {
  constructor(private readonly flightAdapter: FlightMockAdapter) {}

  @Get('search')
  async search(@Query() query: FlightSearchDto): Promise<FlightOption[]> {
    const criteria: FlightSearchCriteria = {
      tripType: query.tripType,
      international: query.international,
      origin: query.origin,
      destination: query.destination,
      departureDate: query.departureDate,
      returnDate: query.returnDate,
      passengers: {
        adults:   query.adults   ?? 1,
        children: query.children ?? 0,
        infants:  query.infants  ?? 0,
      },
      cabinClass: query.cabinClass,
    };

    let results = await this.flightAdapter.search(criteria);

    // Apply filters
    if (query.maxPrice !== undefined) {
      results = results.filter((f) => f.priceAmount <= query.maxPrice!);
    }
    if (query.maxStops !== undefined) {
      results = results.filter((f) => f.stops <= query.maxStops!);
    }
    if (query.airline) {
      const searchAirline = query.airline.toLowerCase();
      results = results.filter((f) => f.airline.toLowerCase().includes(searchAirline));
    }

    // Apply sorting
    if (query.sortBy) {
      const order = query.sortOrder === 'desc' ? -1 : 1;
      results.sort((a, b) => {
        if (query.sortBy === 'price') {
          return (a.priceAmount - b.priceAmount) * order;
        }
        if (query.sortBy === 'duration') {
          return (a.durationMinutes - b.durationMinutes) * order;
        }
        if (query.sortBy === 'departure_time') {
          return (new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime()) * order;
        }
        return 0;
      });
    }

    return results;
  }
}
