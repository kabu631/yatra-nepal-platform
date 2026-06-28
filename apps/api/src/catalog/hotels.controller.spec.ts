import { Test, TestingModule } from '@nestjs/testing';
import { HotelsController } from './hotels.controller';
import { HotelMockAdapter } from './adapters/hotel-mock.adapter';
import { BadRequestException } from '@nestjs/common';

describe('HotelsController & HotelMockAdapter', () => {
  let controller: HotelsController;
  let adapter: HotelMockAdapter;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HotelsController],
      providers: [HotelMockAdapter],
    }).compile();

    controller = module.get<HotelsController>(HotelsController);
    adapter = module.get<HotelMockAdapter>(HotelMockAdapter);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
    expect(adapter).toBeDefined();
  });

  describe('search', () => {
    it('should return mock Pokhara hotels', async () => {
      const results = await controller.search({
        location: 'Pokhara',
        checkIn: '2026-07-10',
        checkOut: '2026-07-12',
        rooms: 1,
        guests: 2,
      });

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].priceCurrency).toBe('NPR');
      expect(results[0].checkIn).toBe('2026-07-10');
      expect(results[0].nights).toBe(2);
      expect(results[0].property).toContain('Himalayan Oasis');
    });

    it('should filter by max price', async () => {
      const results = await controller.search({
        location: 'Pokhara',
        checkIn: '2026-07-10',
        checkOut: '2026-07-11',
        maxPrice: 600000, // 6,000 NPR in paisa (Deluxe is 8000 so it should be filtered out)
      });

      expect(results.length).toBe(1);
      expect(results[0].property).toBe('Lakeside View Hotel');
    });

    it('should filter by star rating', async () => {
      const results = await controller.search({
        location: 'Pokhara',
        checkIn: '2026-07-10',
        checkOut: '2026-07-11',
        starRating: 4,
      });

      expect(results.length).toBe(1);
      expect(results[0].property).toBe('Hotel Himalayan Oasis Stay');
    });

    it('should sort by price', async () => {
      const results = await controller.search({
        location: 'Pokhara',
        checkIn: '2026-07-10',
        checkOut: '2026-07-11',
        sortBy: 'price',
        sortOrder: 'asc',
      });

      expect(results[0].priceAmount).toBeLessThan(results[1].priceAmount);
    });
  });

  describe('hold validation', () => {
    it('should require guest names', async () => {
      const optionRef = 'MOCK_LakesideViewHotel_StandardRoom_500000_NPR_true';
      await expect(
        adapter.hold({
          optionRef,
          guestNames: [],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should succeed with valid selection', async () => {
      const optionRef = 'MOCK_LakesideViewHotel_StandardRoom_500000_NPR_true';
      const res = await adapter.hold({
        optionRef,
        guestNames: ['John Doe', 'Jane Doe'],
      });

      expect(res.holdRef).toBeDefined();
      expect(res.expiry).toBeDefined();
    });
  });
});
