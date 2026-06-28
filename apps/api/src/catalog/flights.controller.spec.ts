import { Test, TestingModule } from '@nestjs/testing';
import { FlightsController } from './flights.controller';
import { FlightMockAdapter } from './adapters/flight-mock.adapter';
import { FlightCabinClass, FlightTripType } from './dto/flight-search.dto';
import { BadRequestException } from '@nestjs/common';

describe('FlightsController & FlightMockAdapter', () => {
  let controller: FlightsController;
  let adapter: FlightMockAdapter;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FlightsController],
      providers: [FlightMockAdapter],
    }).compile();

    controller = module.get<FlightsController>(FlightsController);
    adapter = module.get<FlightMockAdapter>(FlightMockAdapter);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
    expect(adapter).toBeDefined();
  });

  describe('search', () => {
    it('should return mock domestic flights in NPR', async () => {
      const results = await controller.search({
        tripType: FlightTripType.ONE_WAY,
        international: false,
        origin: 'KTM',
        destination: 'PKR',
        departureDate: '2026-06-22',
        adults: 1,
        cabinClass: FlightCabinClass.ECONOMY,
      });

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].priceCurrency).toBe('NPR');
      expect(results[0].international).toBe(false);
      expect(results[0].stops).toBe(0);
    });

    it('should return mock international flights in USD', async () => {
      const results = await controller.search({
        tripType: FlightTripType.ONE_WAY,
        international: true,
        origin: 'KTM',
        destination: 'DOH',
        departureDate: '2026-06-22',
        adults: 1,
        cabinClass: FlightCabinClass.ECONOMY,
      });

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].priceCurrency).toBe('USD');
      expect(results[0].international).toBe(true);
    });

    it('should apply filters on results', async () => {
      const results = await controller.search({
        tripType: FlightTripType.ONE_WAY,
        international: false,
        origin: 'KTM',
        destination: 'PKR',
        departureDate: '2026-06-22',
        adults: 1,
        cabinClass: FlightCabinClass.ECONOMY,
        airline: 'Yeti',
      });

      expect(results.length).toBe(1);
      expect(results[0].airline).toBe('Yeti Airlines');
    });

    it('should apply sorting by price asc', async () => {
      const results = await controller.search({
        tripType: FlightTripType.ONE_WAY,
        international: false,
        origin: 'KTM',
        destination: 'PKR',
        departureDate: '2026-06-22',
        adults: 1,
        cabinClass: FlightCabinClass.ECONOMY,
        sortBy: 'price',
        sortOrder: 'asc',
      });

      for (let i = 0; i < results.length - 1; i++) {
        expect(results[i].priceAmount).toBeLessThanOrEqual(results[i + 1].priceAmount);
      }
    });
  });

  describe('hold validation', () => {
    it('should require passport info for international flights', async () => {
      const optionRef = 'MOCK_QatarAirways_QA-100_75000_USD_true';
      
      await expect(
        adapter.hold({
          optionRef,
          passengers: [
            {
              fullName: 'John Doe',
              gender: 'male',
              dateOfBirth: '1990-01-01',
              // missing passport number, expiry, nationality
            },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should succeed for domestic flights without passport info', async () => {
      const optionRef = 'MOCK_YetiAirlines_YT-100_650000_NPR_false';
      
      const res = await adapter.hold({
        optionRef,
        passengers: [
          {
            fullName: 'John Doe',
            gender: 'male',
            dateOfBirth: '1990-01-01',
          },
        ],
      });

      expect(res.holdRef).toBeDefined();
      expect(res.expiry).toBeDefined();
    });
  });
});
