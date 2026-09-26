import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Currency, ServiceCategory, UserRole } from '@prisma/client';
import { BookingsService, MAX_ADDONS_PER_BOOKING, parseAddons } from './bookings.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { SupplierAdapterRegistry } from '../suppliers/supplier-adapter-registry.service';
import { PaymentsService } from '../payments/payments.service';
import { PromoService } from '../promo/promo.service';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { CacheInvalidationService } from '../common/cache-invalidation.service';
import { NotificationsService } from '../mail/notifications.service';

// ── shared test fixtures ───────────────────────────────────────────────────

const PACKAGE_ID  = 'pkg-1';
const DEPARTURE_ID = 'dep-1';
const USER_ID = 'user-1';
const OTHER_USER_ID = 'user-2';
const ADMIN_USER_ID = 'admin-1';

// Relative to now so the fixtures never become past departures.
const DAY_MS = 24 * 60 * 60 * 1000;
const DEPARTURE_START = new Date(Date.now() + 30 * DAY_MS);
const DEPARTURE_END = new Date(Date.now() + 43 * DAY_MS);

const mockDeparture = {
  id: DEPARTURE_ID,
  packageId: PACKAGE_ID,
  startDate: DEPARTURE_START,
  endDate: DEPARTURE_END,
  totalSlots: 12,
  bookedSlots: 4,
  priceAmount: 8_500_000, // 85,000 NPR
  priceCurrency: Currency.NPR,
  foreignPriceAmount: null,
  isActive: true,
  package: {
    id: PACKAGE_ID,
    priceAmount: 8_500_000,
    priceCurrency: Currency.NPR,
    foreignPriceAmount: null,
    permitFeePerDayAmount: null,       // no permit fee — keeps totalAmount assertions unchanged
    commissionPercent: null,           // falls back to supplier
    supplier: { commissionPercent: 15 },
  },
};

const mockBooking = {
  id: 'book-1',
  userId: USER_ID,
  packageId: PACKAGE_ID,
  departureId: DEPARTURE_ID,
  numberOfTravelers: 2,
  totalAmount: 17_000_000,
  totalCurrency: Currency.NPR,
  status: BookingStatus.PENDING,
  commissionPercent: 15,
  commissionAmount: 2_550_000,
  permitFeeAmount: 0,
  permitFeeDays: 0,
  contactEmail: 'john@example.com',
  contactPhone: '+977-9800000001',
  notes: null,
  createdAt: new Date(),
  departure: {
    id: DEPARTURE_ID,
    startDate: DEPARTURE_START,
    endDate: DEPARTURE_END,
    priceAmount: 8_500_000,
    priceCurrency: Currency.NPR,
  },
  package: {
    id: PACKAGE_ID,
    title: 'EBC Trek',
    slug: 'ebc-trek',
    category: ServiceCategory.TREKKING,
    location: 'Khumbu, Nepal',
  },
};

const mockRegistry = {
  get: jest.fn().mockImplementation((_category) => {
    return {
      hold: jest.fn().mockResolvedValue({ holdRef: 'MOCK-HOLD-REF', expiry: new Date(Date.now() + 10 * 60 * 1000) }),
      cancel: jest.fn().mockResolvedValue({ success: true }),
    };
  }),
};

const mockPaymentsService = {
  refund: jest.fn(),
};

const mockPromoService = {
  applyCode: jest.fn(),
};

const mockLoyaltyService = {
  previewRedemption: jest.fn(),
  recordRedemption: jest.fn(),
};

const mockTx = {
  departure:          { findUnique: jest.fn(), update: jest.fn() },
  booking:            { create: jest.fn(), update: jest.fn(), updateMany: jest.fn(), findMany: jest.fn(), findUnique: jest.fn() },
  loyaltyTransaction: { create: jest.fn() },
  payment:            { updateMany: jest.fn() },
  flightDetails:      { create: jest.fn() },
  hotelDetails:       { create: jest.fn() },
  busDetails:         { create: jest.fn() },
  busSeatReservation: { create: jest.fn(), deleteMany: jest.fn() },
  $executeRaw:        jest.fn(),
};

const mockPrisma = {
  booking: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  payment: { updateMany: jest.fn() },
  $transaction: jest.fn().mockImplementation(async (cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
};

// ── suite ─────────────────────────────────────────────────────────────────

describe('BookingsService', () => {
  let service: BookingsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockTx.booking.findUnique.mockResolvedValue(mockBooking);
    mockTx.booking.updateMany.mockResolvedValue({ count: 1 });
    mockTx.payment.updateMany.mockResolvedValue({ count: 0 });
    const module = await Test.createTestingModule({
      providers: [
        { provide: NotificationsService, useValue: { bookingConfirmed: jest.fn(), passwordReset: jest.fn(), contactMessage: jest.fn() } },
        BookingsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: SupplierAdapterRegistry, useValue: mockRegistry },
        { provide: PaymentsService, useValue: mockPaymentsService },
        { provide: PromoService, useValue: mockPromoService },
        { provide: LoyaltyService, useValue: mockLoyaltyService },
        { provide: CacheInvalidationService, useValue: { invalidateCatalog: jest.fn() } },
      ],
    }).compile();
    service = module.get(BookingsService);
  });

  // ── create ────────────────────────────────────────────────────────────────

  describe('create', () => {
    const dto: CreateBookingDto = {
      departureId: DEPARTURE_ID,
      numberOfTravelers: 2,
      contactEmail: 'john@example.com',
      contactPhone: '+977-9800000001',
    };

    beforeEach(() => {
      mockTx.departure.findUnique.mockResolvedValue(mockDeparture);
      mockTx.$executeRaw.mockResolvedValue(1); // 1 row updated = success
      mockTx.booking.create.mockResolvedValue(mockBooking);
      mockTx.booking.findUnique.mockResolvedValue(mockBooking);
    });

    it('creates booking with correct amounts and commission snapshot', async () => {
      const result = await service.create(USER_ID, dto);

      expect(mockTx.booking.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: USER_ID,
            departureId: DEPARTURE_ID,
            numberOfTravelers: 2,
            totalAmount: 17_000_000,   // 85,000 NPR × 2 (no permit fee)
            commissionPercent: 15,     // from supplier fallback
            commissionAmount: 2_550_000, // 15% of 17,000,000
            permitFeeAmount: 0,
            permitFeeDays: 0,
          }),
        }),
      );
      expect(result).toBeDefined();
    });

    it('uses product commissionPercent override over supplier default', async () => {
      mockTx.departure.findUnique.mockResolvedValue({
        ...mockDeparture,
        package: {
          ...mockDeparture.package,
          commissionPercent: 20, // override
        },
      });

      await service.create(USER_ID, dto);

      expect(mockTx.booking.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ commissionPercent: 20 }),
        }),
      );
    });

    it('uses departure priceAmount when set (not package price)', async () => {
      mockTx.departure.findUnique.mockResolvedValue({
        ...mockDeparture,
        priceAmount: 9_500_000, // departure-level override
      });

      await service.create(USER_ID, dto);

      expect(mockTx.booking.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            totalAmount: 19_000_000, // 95,000 NPR × 2
          }),
        }),
      );
    });

    it('throws NotFoundException when departure does not exist', async () => {
      mockTx.departure.findUnique.mockResolvedValue(null);

      await expect(service.create(USER_ID, dto)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when departure is inactive', async () => {
      mockTx.departure.findUnique.mockResolvedValue({ ...mockDeparture, isActive: false });

      await expect(service.create(USER_ID, dto)).rejects.toThrow(NotFoundException);
    });

    it('throws ConflictException when $executeRaw returns 0 (no slots)', async () => {
      mockTx.$executeRaw.mockResolvedValue(0);

      await expect(service.create(USER_ID, dto)).rejects.toThrow(ConflictException);
    });

    it('uses atomic SQL update — $executeRaw called inside transaction', async () => {
      await service.create(USER_ID, dto);

      expect(mockTx.$executeRaw).toHaveBeenCalled();
      // Confirm the update happens within $transaction (not on outer prisma)
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });
  });

  // ── findAllForUser ─────────────────────────────────────────────────────────

  describe('findAllForUser', () => {
    it('returns only the requesting user\'s bookings', async () => {
      mockPrisma.booking.findMany.mockResolvedValue([mockBooking]);

      const result = await service.findAllForUser(USER_ID);

      expect(mockPrisma.booking.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: USER_ID } }),
      );
      expect(result).toHaveLength(1);
    });
  });

  // ── findOne ───────────────────────────────────────────────────────────────

  describe('findOne', () => {
    const mockRow = { ...mockBooking, userId: USER_ID };

    it('returns booking for the owner', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue(mockRow);

      const result = await service.findOne('book-1', USER_ID, UserRole.CUSTOMER);

      expect(result).toBeDefined();
      // userId must be stripped from customer response
      expect((result as Record<string, unknown>).userId).toBeUndefined();
    });

    it('throws ForbiddenException when a non-owner customer requests', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue(mockRow);

      await expect(
        service.findOne('book-1', OTHER_USER_ID, UserRole.CUSTOMER),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows ADMIN to see any booking', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue(mockRow);

      await expect(
        service.findOne('book-1', ADMIN_USER_ID, UserRole.ADMIN),
      ).resolves.toBeDefined();
    });

    it('throws NotFoundException for an unknown booking id', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue(null);

      await expect(
        service.findOne('unknown', USER_ID, UserRole.CUSTOMER),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ── cancel ────────────────────────────────────────────────────────────────

  describe('cancel', () => {
    const bookingRow = {
      id: 'book-1',
      userId: USER_ID,
      status: BookingStatus.PENDING,
      numberOfTravelers: 2,
      departureId: DEPARTURE_ID,
      externalReference: null,
      package: { category: ServiceCategory.TREKKING },
      addons: [],
      payments: [],
    };

    beforeEach(() => {
      mockPrisma.booking.findUnique.mockResolvedValue(bookingRow);
      mockTx.departure.update.mockResolvedValue({});
      mockTx.booking.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.payment.updateMany.mockResolvedValue({ count: 0 });
    });

    it('cancels a PENDING booking and decrements departure slots', async () => {
      const result = await service.cancel('book-1', USER_ID, UserRole.CUSTOMER);

      expect(mockTx.departure.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { bookedSlots: { decrement: 2 } },
        }),
      );
      expect(mockTx.booking.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: BookingStatus.CANCELLED },
        }),
      );
      expect(result).toBeDefined();
    });

    it('requires refund review for a CONFIRMED booking', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue({ ...bookingRow, status: BookingStatus.CONFIRMED });

      await expect(service.cancel('book-1', USER_ID, UserRole.CUSTOMER)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws BadRequestException when booking is already CANCELLED', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue({ ...bookingRow, status: BookingStatus.CANCELLED });

      await expect(service.cancel('book-1', USER_ID, UserRole.CUSTOMER)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws BadRequestException when booking is COMPLETED', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue({ ...bookingRow, status: BookingStatus.COMPLETED });

      await expect(service.cancel('book-1', USER_ID, UserRole.CUSTOMER)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws ForbiddenException when non-owner tries to cancel', async () => {
      await expect(
        service.cancel('book-1', OTHER_USER_ID, UserRole.CUSTOMER),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows ADMIN to cancel any booking', async () => {
      await expect(
        service.cancel('book-1', ADMIN_USER_ID, UserRole.ADMIN),
      ).resolves.toBeDefined();
    });
  });

  // ── complete ──────────────────────────────────────────────────────────────

  describe('complete', () => {
    const confirmedRow = { userId: USER_ID, status: BookingStatus.CONFIRMED };

    beforeEach(() => {
      mockPrisma.booking.findUnique.mockResolvedValue(confirmedRow);
      mockTx.booking.update.mockResolvedValue({ ...mockBooking, status: BookingStatus.COMPLETED });
      mockTx.loyaltyTransaction.create.mockResolvedValue({});
    });

    it('moves status to COMPLETED and awards loyalty points', async () => {
      await service.complete('book-1');

      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: BookingStatus.COMPLETED } }),
      );
      expect(mockTx.loyaltyTransaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: USER_ID,
            bookingId: 'book-1',
            referenceType: 'BOOKING',
            referenceId: 'book-1',
            points: expect.any(Number),
          }),
        }),
      );
    });

    it('swallows P2002 (idempotent re-award)', async () => {
      const p2002 = Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
      mockTx.loyaltyTransaction.create.mockRejectedValue(p2002);

      // Should not throw — duplicate award is silently ignored
      await expect(service.complete('book-1')).resolves.toBeDefined();
    });

    it('re-throws non-P2002 errors from loyalty create', async () => {
      const dbErr = Object.assign(new Error('DB error'), { code: 'P2003' });
      mockTx.loyaltyTransaction.create.mockRejectedValue(dbErr);

      await expect(service.complete('book-1')).rejects.toThrow('DB error');
    });

    it('throws BadRequestException when booking is not CONFIRMED', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue({ ...confirmedRow, status: BookingStatus.PENDING });

      await expect(service.complete('book-1')).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException for unknown booking', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue(null);
      await expect(service.complete('unknown-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create external bookings (Hotels and Buses)', () => {
    it('creates hotel details when booking a hotel package', async () => {
      const hotelDeparture = {
        ...mockDeparture,
        package: {
          ...mockDeparture.package,
          category: ServiceCategory.HOTEL,
        },
      };
      mockTx.departure.findUnique.mockResolvedValue(hotelDeparture);
      mockTx.$executeRaw.mockResolvedValue(1);
      mockTx.booking.create.mockResolvedValue({
        ...mockBooking,
        package: {
          ...mockBooking.package,
          category: ServiceCategory.HOTEL,
        },
      });

      const selection = {
        optionRef: 'MOCK_Hotel_Deluxe_800000_NPR_true',
        checkIn: '2026-07-10',
        checkOut: '2026-07-12',
        guestNames: ['John Doe'],
        boardType: 'Bed & Breakfast',
        cancellationPolicy: 'Free Cancellation',
      };

      await service.create(USER_ID, {
        departureId: DEPARTURE_ID,
        numberOfTravelers: 1,
        contactEmail: 'john@example.com',
        contactPhone: '+977-9800000001',
        selection,
      });

      expect(mockTx.hotelDetails.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            property: 'Hotel',
            roomType: 'Deluxe',
            nights: 2,
            guestNames: ['John Doe'],
          }),
        }),
      );
    });

    it('creates bus details and performs seat checks when booking a bus package', async () => {
      const busDeparture = {
        ...mockDeparture,
        package: {
          ...mockDeparture.package,
          category: ServiceCategory.BUS,
        },
      };
      mockTx.departure.findUnique.mockResolvedValue(busDeparture);
      mockTx.$executeRaw.mockResolvedValue(1);
      mockTx.booking.create.mockResolvedValue({
        ...mockBooking,
        package: {
          ...mockBooking.package,
          category: ServiceCategory.BUS,
        },
      });
      mockTx.booking.findMany.mockResolvedValue([]); // no other bookings

      const selection = {
        optionRef: 'MOCK_NepalExpress_Bus99_120000_NPR',
        seatNumbers: ['A1', 'A2'],
        boardingPoint: 'Kalanki',
        dropoffPoint: 'Pokhara',
        busClass: 'Deluxe AC',
        departureTime: '2026-07-10T07:00:00Z',
      };

      await service.create(USER_ID, {
        departureId: DEPARTURE_ID,
        numberOfTravelers: 2,
        contactEmail: 'john@example.com',
        contactPhone: '+977-9800000001',
        selection,
      });

      expect(mockTx.busDetails.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            operatorRef: 'NepalExpress',
            seatNumbers: ['A1', 'A2'],
            boardingPoint: 'Kalanki',
            dropoffPoint: 'Pokhara',
          }),
        }),
      );
    });

    it('throws BadRequestException if selected seats count does not match travelers', async () => {
      const busDeparture = {
        ...mockDeparture,
        package: {
          ...mockDeparture.package,
          category: ServiceCategory.BUS,
        },
      };
      mockTx.departure.findUnique.mockResolvedValue(busDeparture);
      mockTx.$executeRaw.mockResolvedValue(1);
      mockTx.booking.create.mockResolvedValue({
        ...mockBooking,
        package: {
          ...mockBooking.package,
          category: ServiceCategory.BUS,
        },
      });

      const selection = {
        optionRef: 'MOCK_NepalExpress_Bus99_120000_NPR',
        seatNumbers: ['A1'], // only 1 seat, but 2 travelers
        boardingPoint: 'Kalanki',
        dropoffPoint: 'Pokhara',
      };

      await expect(
        service.create(USER_ID, {
          departureId: DEPARTURE_ID,
          numberOfTravelers: 2,
          contactEmail: 'john@example.com',
          contactPhone: '+977-9800000001',
          selection,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws ConflictException if selected seats are already reserved', async () => {
      const busDeparture = {
        ...mockDeparture,
        package: {
          ...mockDeparture.package,
          category: ServiceCategory.BUS,
        },
      };
      mockTx.departure.findUnique.mockResolvedValue(busDeparture);
      mockTx.$executeRaw.mockResolvedValue(1);
      mockTx.booking.create.mockResolvedValue({
        ...mockBooking,
        package: {
          ...mockBooking.package,
          category: ServiceCategory.BUS,
        },
      });
      // Seat A1 is already taken — simulate P2002 unique constraint violation
      mockTx.busSeatReservation.create.mockRejectedValueOnce(
        Object.assign(new Error('Unique constraint violated'), { code: 'P2002' }),
      );

      const selection = {
        optionRef: 'MOCK_NepalExpress_Bus99_120000_NPR',
        seatNumbers: ['A1', 'A2'], // A1 conflicts
        boardingPoint: 'Kalanki',
        dropoffPoint: 'Pokhara',
      };

      await expect(
        service.create(USER_ID, {
          departureId: DEPARTURE_ID,
          numberOfTravelers: 2,
          contactEmail: 'john@example.com',
          contactPhone: '+977-9800000001',
          selection,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects an add-on whose departure has already started', async () => {
      mockTx.departure.findUnique
        .mockResolvedValueOnce(mockDeparture)
        .mockResolvedValueOnce({
          id: 'addon-dep-old',
          isActive: true,
          startDate: new Date(Date.now() - DAY_MS),
          totalSlots: 10,
          bookedSlots: 0,
          priceAmount: 500000,
          priceCurrency: Currency.NPR,
          package: { id: 'addon-pkg', title: 'Paragliding', isActive: true, category: ServiceCategory.ADVENTURE, commissionPercent: 10, supplier: { commissionPercent: 10 } },
        });
      mockTx.$executeRaw.mockResolvedValue(1);
      mockTx.booking.create.mockResolvedValueOnce(mockBooking);

      await expect(
        service.create(USER_ID, {
          departureId: DEPARTURE_ID,
          numberOfTravelers: 1,
          contactEmail: 'john@example.com',
          contactPhone: '+977-9800000001',
          selection: { addons: [{ departureId: 'addon-dep-old', numberOfTravelers: 1 }] },
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects add-ons from a deactivated product', async () => {
      mockTx.departure.findUnique
        .mockResolvedValueOnce(mockDeparture)
        .mockResolvedValueOnce({
          id: 'addon-dep-hidden',
          isActive: true,
          startDate: DEPARTURE_START,
          totalSlots: 10,
          bookedSlots: 0,
          priceAmount: 500000,
          priceCurrency: Currency.NPR,
          package: { id: 'addon-pkg', title: 'Hidden', isActive: false, category: ServiceCategory.ADVENTURE, commissionPercent: 10, supplier: { commissionPercent: 10 } },
        });
      mockTx.$executeRaw.mockResolvedValue(1);
      mockTx.booking.create.mockResolvedValueOnce(mockBooking);

      await expect(
        service.create(USER_ID, {
          departureId: DEPARTURE_ID,
          numberOfTravelers: 1,
          contactEmail: 'john@example.com',
          contactPhone: '+977-9800000001',
          selection: { addons: [{ departureId: 'addon-dep-hidden', numberOfTravelers: 1 }] },
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('refuses to book a deactivated product through its departure id', async () => {
      mockTx.departure.findUnique.mockResolvedValueOnce({
        ...mockDeparture,
        package: { ...mockDeparture.package, isActive: false },
      });

      await expect(
        service.create(USER_ID, {
          departureId: DEPARTURE_ID,
          numberOfTravelers: 1,
          contactEmail: 'john@example.com',
          contactPhone: '+977-9800000001',
        }),
      ).rejects.toThrow(NotFoundException);
      expect(mockTx.$executeRaw).not.toHaveBeenCalled();
    });

    it('validates add-ons before touching inventory', async () => {
      await expect(
        service.create(USER_ID, {
          departureId: DEPARTURE_ID,
          numberOfTravelers: 1,
          contactEmail: 'john@example.com',
          contactPhone: '+977-9800000001',
          selection: { addons: [{ departureId: 'addon-dep-1', numberOfTravelers: -3 }] },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('creates add-on bookings linked to parent when selection.addons is provided', async () => {
      // Mock main departure and addon departure
      mockTx.departure.findUnique
        .mockResolvedValueOnce(mockDeparture)
        .mockResolvedValueOnce({
          id: 'addon-dep-1',
          isActive: true,
          startDate: DEPARTURE_START,
          totalSlots: 10,
          bookedSlots: 2,
          priceAmount: 500000,
          priceCurrency: Currency.NPR,
          package: {
            id: 'addon-pkg-1',
            title: 'Addon Hotel Stay',
            category: ServiceCategory.HOTEL,
            commissionPercent: 10,
            supplier: { commissionPercent: 10 },
          },
        });

      mockTx.$executeRaw.mockResolvedValue(1);
      
      mockTx.booking.create
        .mockResolvedValueOnce(mockBooking)
        .mockResolvedValueOnce({
          ...mockBooking,
          id: 'addon-booking-1',
          packageId: 'addon-pkg-1',
          departureId: 'addon-dep-1',
          parentBookingId: mockBooking.id,
        });

      await service.create(USER_ID, {
        departureId: DEPARTURE_ID,
        numberOfTravelers: 2,
        contactEmail: 'john@example.com',
        contactPhone: '+977-9800000001',
        selection: {
          addons: [
            {
              departureId: 'addon-dep-1',
              numberOfTravelers: 2,
              selection: {
                optionRef: 'MOCK_AddonHotel_Deluxe_1000000_NPR_true',
                checkIn: '2026-07-10',
                checkOut: '2026-07-12',
                guestNames: ['John Doe', 'Jane Doe'],
              },
            },
          ],
        },
      });

      expect(mockTx.booking.create).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          data: expect.objectContaining({
            parentBookingId: mockBooking.id,
            packageId: 'addon-pkg-1',
            departureId: 'addon-dep-1',
          }),
        }),
      );
      
      expect(mockTx.hotelDetails.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            bookingId: 'addon-booking-1',
            guestNames: ['John Doe', 'Jane Doe'],
          }),
        }),
      );
    });
  });
});

describe('parseAddons', () => {
  it('returns an empty list when there are no add-ons', () => {
    expect(parseAddons(undefined, 'dep-1')).toEqual([]);
    expect(parseAddons(null, 'dep-1')).toEqual([]);
  });

  it('accepts well-formed add-ons', () => {
    expect(
      parseAddons([{ departureId: ' dep-2 ', numberOfTravelers: 2, selection: { seat: 'A1' } }], 'dep-1'),
    ).toEqual([{ departureId: 'dep-2', numberOfTravelers: 2, selection: { seat: 'A1' } }]);
  });

  it.each([
    ['a negative traveller count', [{ departureId: 'dep-2', numberOfTravelers: -3 }]],
    ['zero travellers', [{ departureId: 'dep-2', numberOfTravelers: 0 }]],
    ['a fractional traveller count', [{ departureId: 'dep-2', numberOfTravelers: 1.5 }]],
    ['a traveller count sent as text', [{ departureId: 'dep-2', numberOfTravelers: '2' }]],
    ['more than 50 travellers', [{ departureId: 'dep-2', numberOfTravelers: 51 }]],
    ['a missing departure', [{ numberOfTravelers: 1 }]],
    ['the primary departure again', [{ departureId: 'dep-1', numberOfTravelers: 1 }]],
    ['the same departure twice', [
      { departureId: 'dep-2', numberOfTravelers: 1 },
      { departureId: 'dep-2', numberOfTravelers: 1 },
    ]],
    ['a non-list value', { departureId: 'dep-2', numberOfTravelers: 1 }],
  ])('rejects %s', (_label, raw) => {
    expect(() => parseAddons(raw, 'dep-1')).toThrow(BadRequestException);
  });

  it('caps the number of add-ons per booking', () => {
    const many = Array.from({ length: MAX_ADDONS_PER_BOOKING + 1 }, (_, i) => ({ departureId: 'dep-' + (i + 10), numberOfTravelers: 1 }));
    expect(() => parseAddons(many, 'dep-1')).toThrow(BadRequestException);
  });
});
