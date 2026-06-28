import { Module, OnModuleInit } from '@nestjs/common';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { FlightMockAdapter } from './adapters/flight-mock.adapter';
import { HotelMockAdapter } from './adapters/hotel-mock.adapter';
import { BusMockAdapter } from './adapters/bus-mock.adapter';
import { SupplierAdapterRegistry } from '../suppliers/supplier-adapter-registry.service';
import { ServiceCategory } from '@prisma/client';
import { FlightsController } from './flights.controller';
import { HotelsController } from './hotels.controller';
import { BusesController } from './buses.controller';

@Module({
  controllers: [CatalogController, FlightsController, HotelsController, BusesController],
  providers: [CatalogService, FlightMockAdapter, HotelMockAdapter, BusMockAdapter],
  exports: [CatalogService, FlightMockAdapter, HotelMockAdapter, BusMockAdapter],
})
export class CatalogModule implements OnModuleInit {
  constructor(
    private readonly registry: SupplierAdapterRegistry,
    private readonly flightAdapter: FlightMockAdapter,
    private readonly hotelAdapter: HotelMockAdapter,
    private readonly busAdapter: BusMockAdapter,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_MOCK_ADAPTERS === 'true') {
      this.registry.register(ServiceCategory.FLIGHT, this.flightAdapter);
      this.registry.register(ServiceCategory.HOTEL, this.hotelAdapter);
      this.registry.register(ServiceCategory.BUS, this.busAdapter);
    }
  }
}
