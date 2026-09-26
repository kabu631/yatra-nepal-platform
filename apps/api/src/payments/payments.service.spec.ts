import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Currency, PaymentProvider, PaymentStatus, ServiceCategory } from '@prisma/client';
import { PaymentsService } from './payments.service';
import { PrismaService } from '../prisma/prisma.service';
import { FakeProvider } from './providers/fake.provider';
import { EsewaProvider } from './providers/esewa.provider';
import { KhaltiProvider } from './providers/khalti.provider';
import { ConnectIpsProvider } from './providers/connectips.provider';
import { StripeProvider } from './providers/stripe.provider';
import { SupplierAdapterRegistry } from '../suppliers/supplier-adapter-registry.service';
import { NotificationsService } from '../mail/notifications.service';

// ── fixtures ──────────────────────────────────────────────────────────────

const USER_ID     = 'user-1';
const OTHER_ID    = 'user-2';
const BOOKING_ID  = 'bk-1';
const PAYMENT_ID  = 'pay-1';
const DEP_ID      = 'dep-1';
const REF_SUCCESS = 'SUCCESS_abc';
const REF_FAIL    = `FAIL_${REF_SUCCESS}`;

const pendingBooking = {
  id: BOOKING_ID,
  userId: USER_ID,
  status: BookingStatus.PENDING,
  totalAmount: 17_000_000,
  totalCurrency: Currency.NPR,
  addons: [],
};

const pendingPayment = {
  id: PAYMENT_ID,
  bookingId: BOOKING_ID,
  provider: PaymentProvider.FAKE,
  status: PaymentStatus.PENDING,
  amount: 17_000_000,
  currency: Currency.NPR,
  providerReference: REF_SUCCESS,
  booking: {
    id: BOOKING_ID,
    userId: USER_ID,
    departureId: DEP_ID,
    numberOfTravelers: 2,
    status: BookingStatus.PENDING,
    externalReference: 'MOCK_HOLD_123',
    package: {
      category: 'TOUR_PACKAGE',
    },
    addons: [],
  },
};

// ── mock setup ────────────────────────────────────────────────────────────

const mockTx = {
  payment:            { create: jest.fn(), update: jest.fn(), updateMany: jest.fn(), count: jest.fn().mockResolvedValue(0) },
  booking:            { update: jest.fn() },
  departure:          { update: jest.fn() },
  flightDetails:      { update: jest.fn() },
  hotelDetails:       { update: jest.fn() },
  busDetails:         { update: jest.fn() },
  busSeatReservation: { deleteMany: jest.fn() },
  paymentEvent:       { create: jest.fn() },
  auditLog:           { create: jest.fn() },
};

const mockPrisma = {
  booking:      { findUnique: jest.fn() },
  payment:      {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  paymentEvent: { create: jest.fn() },
  auditLog:     { create: jest.fn() },
  $transaction: jest.fn().mockImplementation(async (cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
};

const mockFake = {
  initiate: jest.fn(),
  verify: jest.fn(),
  refund: jest.fn(),
  cancel: jest.fn(),
};

// eSewa can't cancel an attempt, so the time window applies.
const mockEsewa = {
  initiate: jest.fn(),
  verify: jest.fn(),
  refund: jest.fn(),
};

const mockFlightAdapter = {
  confirm: jest.fn(),
  cancel: jest.fn(),
};

const mockHotelAdapter = {
  confirm: jest.fn(),
  cancel: jest.fn(),
};

const mockBusAdapter = {
  confirm: jest.fn(),
  cancel: jest.fn(),
};

const mockRegistry = {
  get: jest.fn().mockImplementation((category) => {
    if (category === 'FLIGHT') return mockFlightAdapter;
    if (category === 'HOTEL') return mockHotelAdapter;
    if (category === 'BUS') return mockBusAdapter;
    return undefined;
  }),
};

// ── suite ─────────────────────────────────────────────────────────────────

describe('PaymentsService', () => {
  let service: PaymentsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.payment.updateMany.mockResolvedValue({ count: 1 });
    mockTx.payment.updateMany.mockResolvedValue({ count: 1 });
    const module = await Test.createTestingModule({
      providers: [
        { provide: NotificationsService, useValue: { bookingConfirmed: jest.fn(), passwordReset: jest.fn(), contactMessage: jest.fn() } },
        PaymentsService,
        { provide: PrismaService,            useValue: mockPrisma },
        { provide: FakeProvider,             useValue: mockFake },
        { provide: EsewaProvider,            useValue: mockEsewa },
        { provide: KhaltiProvider,           useValue: {} },
        { provide: ConnectIpsProvider,       useValue: {} },
        { provide: StripeProvider,           useValue: {} },
        { provide: SupplierAdapterRegistry,  useValue: mockRegistry },
      ],
    }).compile();
    service = module.get(PaymentsService);
  });

  // ── initiate ──────────────────────────────────────────────────────────────

  describe('initiate', () => {
    beforeEach(() => {
      mockPrisma.booking.findUnique.mockResolvedValue(pendingBooking);
      mockPrisma.payment.findFirst.mockResolvedValue(null);
      mockFake.initiate.mockResolvedValue({ providerReference: 'FAKE_ref_123' });
      mockTx.payment.create.mockResolvedValue({
        id: PAYMENT_ID, status: PaymentStatus.PENDING,
        amount: 17_000_000, currency: Currency.NPR, providerReference: null,
      });
      mockTx.payment.update.mockResolvedValue({
        id: PAYMENT_ID, status: PaymentStatus.PENDING,
        amount: 17_000_000, currency: Currency.NPR, providerReference: 'FAKE_ref_123',
      });
      mockPrisma.payment.findFirst.mockResolvedValue(null);
      mockPrisma.payment.updateMany.mockResolvedValue({ count: 1 });
    });

    it('creates a PENDING payment and returns paymentId + providerReference', async () => {
      const result = await service.initiate(USER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.FAKE });

      expect(result.paymentId).toBe(PAYMENT_ID);
      expect(result.providerReference).toBe('FAKE_ref_123');
      // payment is created inside $transaction, so check mockTx not mockPrisma
      expect(mockTx.payment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            bookingId: BOOKING_ID,
            provider: PaymentProvider.FAKE,
            status: PaymentStatus.PENDING,
            amount: 17_000_000,
          }),
        }),
      );
    });

    it('throws NotFoundException for unknown booking', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue(null);
      await expect(
        service.initiate(USER_ID, { bookingId: 'bad', provider: PaymentProvider.FAKE }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when user does not own the booking', async () => {
      await expect(
        service.initiate(OTHER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.FAKE }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException when booking is not PENDING', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue({ ...pendingBooking, status: BookingStatus.CONFIRMED });
      await expect(
        service.initiate(USER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.FAKE }),
      ).rejects.toThrow(BadRequestException);
    });

    const openAttempt = (over: Record<string, unknown> = {}) => ({
      id: 'existing-pay',
      status: PaymentStatus.PENDING,
      provider: PaymentProvider.ESEWA,
      providerReference: 'esewa-ref',
      createdAt: new Date(Date.now() - 5 * 60_000),
      amount: 17_000_000,
      currency: Currency.NPR,
      ...over,
    });

    it('refuses a new payment when the booking is already paid', async () => {
      mockPrisma.payment.findFirst.mockResolvedValue(openAttempt({ status: PaymentStatus.PAID }));
      await expect(
        service.initiate(USER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.FAKE }),
      ).rejects.toThrow(ConflictException);
      expect(mockTx.payment.create).not.toHaveBeenCalled();
    });

    it('asks the traveller to wait while a recent gateway attempt could still be paid', async () => {
      mockPrisma.payment.findFirst.mockResolvedValue(openAttempt());
      await expect(
        service.initiate(USER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.FAKE }),
      ).rejects.toThrow(/start a new payment in [0-9]+ min/);
      expect(mockPrisma.payment.updateMany).not.toHaveBeenCalled();
    });

    it('retires an abandoned attempt once it is too old to be paid, then starts a new one', async () => {
      mockPrisma.payment.findFirst.mockResolvedValue(openAttempt({ createdAt: new Date(Date.now() - 2 * 60 * 60_000) }));
      await service.initiate(USER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.FAKE });
      expect(mockPrisma.payment.updateMany).toHaveBeenCalledWith({
        where: { id: 'existing-pay', status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.FAILED },
      });
      expect(mockPrisma.paymentEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ eventType: 'SUPERSEDED' }) }),
      );
      expect(mockTx.payment.create).toHaveBeenCalled();
    });

    it('retires an attempt straight away when its gateway can cancel it', async () => {
      mockPrisma.payment.findFirst.mockResolvedValue(openAttempt({ provider: PaymentProvider.FAKE, providerReference: 'FAKE_1' }));
      mockFake.cancel.mockResolvedValue(true);
      await service.initiate(USER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.FAKE });
      expect(mockFake.cancel).toHaveBeenCalledWith('FAKE_1');
      expect(mockTx.payment.create).toHaveBeenCalled();
    });

    it('never sends a US dollar booking to a rupee-only wallet', async () => {
      mockPrisma.booking.findUnique.mockResolvedValue({ ...pendingBooking, totalAmount: 50_000, totalCurrency: Currency.USD });
      await expect(
        service.initiate(USER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.ESEWA }),
      ).rejects.toThrow(BadRequestException);
      expect(mockEsewa.initiate).not.toHaveBeenCalled();
    });

    it('numbers attempts so simultaneous clicks cannot both create a payment', async () => {
      mockTx.payment.count.mockResolvedValue(2);
      await service.initiate(USER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.FAKE });
      expect(mockTx.payment.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ idempotencyKey: `pay_init_${BOOKING_ID}_2` }) }),
      );
    });

    it('calculates consolidated totalAmount including all pending add-on bookings', async () => {
      const bookingWithAddons = {
        ...pendingBooking,
        addons: [
          { id: 'addon-bk-1', totalAmount: 3000000, totalCurrency: Currency.NPR, status: BookingStatus.PENDING },
          { id: 'addon-bk-2', totalAmount: 2000000, totalCurrency: Currency.NPR, status: BookingStatus.PENDING },
        ],
      };
      mockPrisma.booking.findUnique.mockResolvedValue(bookingWithAddons);

      await service.initiate(USER_ID, { bookingId: BOOKING_ID, provider: PaymentProvider.FAKE });

      expect(mockFake.initiate).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 22000000,
        })
      );
      expect(mockTx.payment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            amount: 22000000,
          }),
        })
      );
    });
  });

  // ── verify — success path ─────────────────────────────────────────────────

  describe('verify — success path', () => {
    beforeEach(() => {
      mockPrisma.payment.findUnique.mockResolvedValue(pendingPayment);
      mockFake.verify.mockResolvedValue({ success: true, message: 'ok' });
    });

    it('marks payment PAID and booking CONFIRMED', async () => {
      const result = await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS });

      expect(result.status).toBe('SUCCESS');
      expect(mockTx.payment.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: PaymentStatus.PAID }) }),
      );
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: BookingStatus.CONFIRMED }),
        }),
      );
    });

    it('does NOT decrement departure slots on success', async () => {
      await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS });
      expect(mockTx.departure.update).not.toHaveBeenCalled();
    });

    it('throws ConflictException if payment is already PAID', async () => {
      mockPrisma.payment.findUnique.mockResolvedValue({ ...pendingPayment, status: PaymentStatus.PAID });
      await expect(
        service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS }),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ── verify — failure path ─────────────────────────────────────────────────

  describe('verify — failure path', () => {
    beforeEach(() => {
      mockPrisma.payment.findUnique.mockResolvedValue(pendingPayment);
      mockFake.verify.mockResolvedValue({ success: false, message: 'Simulated failure' });
    });

    it('marks payment FAILED and booking CANCELLED', async () => {
      const result = await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_FAIL });

      expect(result.status).toBe('FAILED');
      expect(mockTx.payment.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: PaymentStatus.FAILED }) }),
      );
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: BookingStatus.CANCELLED } }),
      );
    });

    it('releases departure slots on failure', async () => {
      await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_FAIL });

      expect(mockTx.departure.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: DEP_ID },
          data: { bookedSlots: { decrement: 2 } },
        }),
      );
    });

    it('throws BadRequestException if payment already failed', async () => {
      mockPrisma.payment.findUnique.mockResolvedValue({ ...pendingPayment, status: PaymentStatus.FAILED });
      await expect(
        service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_FAIL }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ── FakeProvider unit ─────────────────────────────────────────────────────
  // (Note: FakeProvider unit tests remain unchanged, but extended with refund tests)
  describe('FakeProvider', () => {
    let fake: FakeProvider;
    beforeEach(() => { fake = new FakeProvider(); });

    it('initiate returns a providerReference containing the bookingId', async () => {
      const r = await fake.initiate({ bookingId: 'bk-42', amount: 100, currency: 'NPR' });
      expect(r.providerReference).toContain('bk-42');
    });

    it('verify returns success for a non-FAIL reference', async () => {
      const r = await fake.verify({ providerReference: 'SUCCESS_xyz', amount: 100 });
      expect(r.success).toBe(true);
    });

    it('verify returns failure for a FAIL_ reference', async () => {
      const r = await fake.verify({ providerReference: 'FAIL_xyz', amount: 100 });
      expect(r.success).toBe(false);
    });

    it('refund returns success for a non-REFUND_FAIL reference', async () => {
      const r = await fake.refund({ providerReference: 'SUCCESS_xyz', amount: 100 });
      expect(r.success).toBe(true);
    });

    it('refund returns failure for a REFUND_FAIL reference', async () => {
      const r = await fake.refund({ providerReference: 'REFUND_FAIL_xyz', amount: 100 });
      expect(r.success).toBe(false);
    });
  });

  // ── verify — Supplier Adapter flows ───────────────────────────────────────
  describe('verify — Supplier Adapter flows', () => {
    const flightPayment = {
      ...pendingPayment,
      booking: {
        ...pendingPayment.booking,
        status: BookingStatus.HELD,
        externalReference: 'FLT_HOLD_456',
        package: {
          category: 'FLIGHT',
        },
      },
    };

    beforeEach(() => {
      mockPrisma.payment.findUnique.mockResolvedValue(flightPayment);
      mockFake.verify.mockResolvedValue({ success: true });
      mockFlightAdapter.confirm.mockResolvedValue('PNR-HAPPY-123');
    });

    it('happy path: calls confirm on flight adapter, updates flight_details, and marks booking CONFIRMED', async () => {
      const result = await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS });

      expect(result.status).toBe('SUCCESS');
      expect(mockFlightAdapter.confirm).toHaveBeenCalledWith('FLT_HOLD_456', REF_SUCCESS);
      expect(mockTx.flightDetails.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { bookingId: BOOKING_ID },
          data: { pnrRef: 'PNR-HAPPY-123' },
        }),
      );
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BOOKING_ID },
          data: expect.objectContaining({ status: BookingStatus.CONFIRMED, externalReference: 'PNR-HAPPY-123' }),
        }),
      );
    });

    it('sad path: confirm fails after payment, booking becomes FAILED_AFTER_PAYMENT, triggers auto-refund', async () => {
      mockFlightAdapter.confirm.mockRejectedValue(new Error('Ticketing failed'));
      mockFake.refund.mockResolvedValue({ success: true });

      const result = await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS });

      expect(result.status).toBe('FAILED');
      expect(result.message).toContain('Automatic refund completed');

      // First transaction marks booking as FAILED_AFTER_PAYMENT
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BOOKING_ID },
          data: { status: BookingStatus.FAILED_AFTER_PAYMENT },
        }),
      );

      // Refund call is triggered
      expect(mockFake.refund).toHaveBeenCalledWith({
        providerReference: REF_SUCCESS,
        amount: flightPayment.amount,
      });

      // Second transaction marks booking and payment as REFUNDED, and decrements slots
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BOOKING_ID },
          data: { status: BookingStatus.REFUNDED },
        }),
      );
      expect(mockTx.payment.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id: PAYMENT_ID }),
          data: expect.objectContaining({ status: PaymentStatus.REFUNDED }),
        }),
      );
      expect(mockTx.departure.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: DEP_ID },
          data: { bookedSlots: { decrement: 2 } },
        }),
      );
    });

    it('sad path: confirm fails and refund fails, booking remains FAILED_AFTER_PAYMENT for admin review', async () => {
      mockFlightAdapter.confirm.mockRejectedValue(new Error('Ticketing failed'));
      mockFake.refund.mockResolvedValue({ success: false, message: 'Gateway error' });

      const result = await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS });

      expect(result.status).toBe('FAILED');
      expect(result.message).toContain('Admin review required');
      
      // Booking is FAILED_AFTER_PAYMENT but is NOT updated to REFUNDED
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BOOKING_ID },
          data: { status: BookingStatus.FAILED_AFTER_PAYMENT },
        }),
      );
      expect(mockTx.booking.update).not.toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BOOKING_ID },
          data: { status: BookingStatus.REFUNDED },
        }),
      );
    });

    it('hotel verify: calls confirm on hotel adapter, updates hotelDetails voucherRef, and marks booking CONFIRMED', async () => {
      const hotelPayment = {
        ...pendingPayment,
        booking: {
          ...pendingPayment.booking,
          status: BookingStatus.HELD,
          externalReference: 'HTL_HOLD_456',
          package: {
            category: 'HOTEL',
          },
        },
      };
      mockPrisma.payment.findUnique.mockResolvedValue(hotelPayment);
      mockHotelAdapter.confirm.mockResolvedValue('VCH-HAPPY-123');

      const result = await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS });

      expect(result.status).toBe('SUCCESS');
      expect(mockHotelAdapter.confirm).toHaveBeenCalledWith('HTL_HOLD_456', REF_SUCCESS);
      expect(mockTx.hotelDetails.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { bookingId: BOOKING_ID },
          data: { voucherRef: 'VCH-HAPPY-123' },
        }),
      );
    });

    it('bus verify: calls confirm on bus adapter, updates busDetails ticketRef, and marks booking CONFIRMED', async () => {
      const busPayment = {
        ...pendingPayment,
        booking: {
          ...pendingPayment.booking,
          status: BookingStatus.HELD,
          externalReference: 'BUS_HOLD_456',
          package: {
            category: 'BUS',
          },
        },
      };
      mockPrisma.payment.findUnique.mockResolvedValue(busPayment);
      mockBusAdapter.confirm.mockResolvedValue('TKT-HAPPY-123');

      const result = await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS });

      expect(result.status).toBe('SUCCESS');
      expect(mockBusAdapter.confirm).toHaveBeenCalledWith('BUS_HOLD_456', REF_SUCCESS);
      expect(mockTx.busDetails.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { bookingId: BOOKING_ID },
          data: { ticketRef: 'TKT-HAPPY-123' },
        }),
      );
    });

    it('verifies primary and add-on bookings, confirming all external category adapters', async () => {
      const parentWithAddonsPayment = {
        ...pendingPayment,
        booking: {
          ...pendingPayment.booking,
          status: BookingStatus.HELD,
          externalReference: 'EBC_HOLD_123',
          package: { category: ServiceCategory.TREKKING },
          addons: [
            {
              id: 'addon-bk-hotel',
              departureId: 'addon-dep-hotel',
              numberOfTravelers: 2,
              status: BookingStatus.HELD,
              externalReference: 'HTL_HOLD_123',
              package: { category: ServiceCategory.HOTEL },
            },
            {
              id: 'addon-bk-bus',
              departureId: 'addon-dep-bus',
              numberOfTravelers: 2,
              status: BookingStatus.HELD,
              externalReference: 'BUS_HOLD_123',
              package: { category: ServiceCategory.BUS },
            },
          ],
        },
      };

      mockPrisma.payment.findUnique.mockResolvedValue(parentWithAddonsPayment);
      mockFake.verify.mockResolvedValue({ success: true });
      mockHotelAdapter.confirm.mockResolvedValue('VCH-SUCCESS-999');
      mockBusAdapter.confirm.mockResolvedValue('TKT-SUCCESS-888');

      const result = await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS });

      expect(result.status).toBe('SUCCESS');
      expect(mockHotelAdapter.confirm).toHaveBeenCalledWith('HTL_HOLD_123', REF_SUCCESS);
      expect(mockBusAdapter.confirm).toHaveBeenCalledWith('BUS_HOLD_123', REF_SUCCESS);

      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BOOKING_ID },
          data: expect.objectContaining({ status: BookingStatus.CONFIRMED }),
        })
      );
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'addon-bk-hotel' },
          data: expect.objectContaining({ status: BookingStatus.CONFIRMED, externalReference: 'VCH-SUCCESS-999' }),
        })
      );
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'addon-bk-bus' },
          data: expect.objectContaining({ status: BookingStatus.CONFIRMED, externalReference: 'TKT-SUCCESS-888' }),
        })
      );
    });

    it('rolls back all bookings if any supplier confirmation fails post-payment', async () => {
      const parentWithAddonsPayment = {
        ...pendingPayment,
        booking: {
          ...pendingPayment.booking,
          status: BookingStatus.HELD,
          externalReference: 'EBC_HOLD_123',
          package: { category: ServiceCategory.TREKKING },
          addons: [
            {
              id: 'addon-bk-hotel',
              departureId: 'addon-dep-hotel',
              numberOfTravelers: 2,
              status: BookingStatus.HELD,
              externalReference: 'HTL_HOLD_123',
              package: { category: ServiceCategory.HOTEL },
            },
          ],
        },
      };

      mockPrisma.payment.findUnique.mockResolvedValue(parentWithAddonsPayment);
      mockFake.verify.mockResolvedValue({ success: true });
      mockHotelAdapter.confirm.mockRejectedValue(new Error('Hotel fully booked'));
      mockFake.refund.mockResolvedValue({ success: true });

      const result = await service.verify(USER_ID, { paymentId: PAYMENT_ID, providerReference: REF_SUCCESS });

      expect(result.status).toBe('FAILED');
      expect(result.message).toContain('Automatic refund completed');

      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BOOKING_ID },
          data: { status: BookingStatus.FAILED_AFTER_PAYMENT },
        })
      );
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'addon-bk-hotel' },
          data: { status: BookingStatus.FAILED_AFTER_PAYMENT },
        })
      );

      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BOOKING_ID },
          data: { status: BookingStatus.REFUNDED },
        })
      );
      expect(mockTx.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'addon-bk-hotel' },
          data: { status: BookingStatus.REFUNDED },
        })
      );
      expect(mockTx.departure.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'addon-dep-hotel' },
          data: { bookedSlots: { decrement: 2 } },
        })
      );
      expect(mockTx.departure.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: DEP_ID },
          data: { bookedSlots: { decrement: 2 } },
        })
      );
    });
  });
});
