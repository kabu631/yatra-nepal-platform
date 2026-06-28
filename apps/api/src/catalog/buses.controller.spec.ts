import { Test, TestingModule } from '@nestjs/testing';
import { BusesController } from './buses.controller';
import { BusMockAdapter } from './adapters/bus-mock.adapter';
import { PrismaService } from '../prisma/prisma.service';
import { BookingStatus, Currency } from '@prisma/client';
import { BadRequestException } from '@nestjs/common';

describe('BusesController & BusMockAdapter', () => {
  let controller: BusesController;
  let adapter: BusMockAdapter;
  let prisma: PrismaService;

  const mockPrismaService = {
    booking: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BusesController],
      providers: [
        BusMockAdapter,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    controller = module.get<BusesController>(BusesController);
    adapter = module.get<BusMockAdapter>(BusMockAdapter);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
    expect(adapter).toBeDefined();
  });

  describe('search', () => {
    it('should return simulated buses', async () => {
      const results = await controller.search({
        fromCity: 'Kathmandu',
        toCity: 'Pokhara',
        departureDate: '2026-07-10',
      });

      expect(results.length).toBe(3);
      expect(results[0].operatorName).toBe('Nepal Express Bus Lines');
      expect(results[0].priceCurrency).toBe('NPR');
    });

    it('should filter by bus class', async () => {
      const results = await controller.search({
        fromCity: 'Kathmandu',
        toCity: 'Pokhara',
        departureDate: '2026-07-10',
        busClass: 'VIP',
      });

      expect(results.length).toBe(1);
      expect(results[0].operatorName).toBe('Baba Adventure Travels');
    });
  });

  describe('seats', () => {
    it('should return all seats as available when there are no bookings', async () => {
      mockPrismaService.booking.findMany.mockResolvedValue([]);

      const result = await controller.getSeats('dep-123');

      expect(result.departureId).toBe('dep-123');
      expect(result.seats['A1']).toBe('available');
      expect(result.seats['B10']).toBe('available');
    });

    it('should mark booked seats as occupied', async () => {
      mockPrismaService.booking.findMany.mockResolvedValue([
        {
          id: 'booking-1',
          status: BookingStatus.CONFIRMED,
          holdExpiredAt: null,
          busDetails: {
            seatNumbers: ['A1', 'A2'],
          },
        },
        {
          id: 'booking-2',
          status: BookingStatus.HELD,
          holdExpiredAt: new Date(Date.now() + 100000), // active hold
          busDetails: {
            seatNumbers: ['B5'],
          },
        },
      ]);

      const result = await controller.getSeats('dep-123');

      expect(result.seats['A1']).toBe('occupied');
      expect(result.seats['A2']).toBe('occupied');
      expect(result.seats['B5']).toBe('occupied');
      expect(result.seats['A3']).toBe('available');
    });
  });

  describe('hold validation', () => {
    it('should require seat numbers', async () => {
      const optionRef = 'MOCK_NepalExpressBusLines_BA-PA-9988_120000_NPR';
      await expect(
        adapter.hold({
          optionRef,
          seatNumbers: [],
          boardingPoint: 'Kalanki',
          dropoffPoint: 'Pokhara',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should require boarding/dropoff points', async () => {
      const optionRef = 'MOCK_NepalExpressBusLines_BA-PA-9988_120000_NPR';
      await expect(
        adapter.hold({
          optionRef,
          seatNumbers: ['A1'],
          boardingPoint: '',
          dropoffPoint: '',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
