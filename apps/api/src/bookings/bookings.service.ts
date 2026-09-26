import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { BookingStatus, Currency, PaymentStatus, Prisma, UserRole, ServiceCategory } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { SupplierAdapterRegistry } from '../suppliers/supplier-adapter-registry.service';
import { PaymentsService } from '../payments/payments.service';
import { PromoService } from '../promo/promo.service';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { Cron, CronExpression } from '@nestjs/schedule';

export const LOYALTY_POINTS_PER_BOOKING = 10;

/** Most extras one booking can carry ("frequently booked together" offers up to four). */
export const MAX_ADDONS_PER_BOOKING = 5;

interface AddonRequest {
  departureId: string;
  numberOfTravelers: number;
  selection?: Record<string, unknown>;
}

/**
 * Validates the add-ons list from a booking request. Traveller counts feed straight
 * into slot accounting and the amount charged, so a negative or fractional count
 * would release inventory and discount the booking — reject anything but 1–50.
 */
export function parseAddons(raw: unknown, primaryDepartureId: string): AddonRequest[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new BadRequestException('Add-ons must be a list');
  if (raw.length > MAX_ADDONS_PER_BOOKING) {
    throw new BadRequestException(`A booking can include at most ${MAX_ADDONS_PER_BOOKING} add-ons`);
  }

  const seen = new Set<string>([primaryDepartureId]);
  return raw.map((entry: unknown) => {
    const addon = (entry ?? {}) as Record<string, unknown>;
    const departureId = typeof addon.departureId === 'string' ? addon.departureId.trim() : '';
    const travelers = addon.numberOfTravelers;

    if (!departureId) throw new BadRequestException('Each add-on needs a departure');
    if (typeof travelers !== 'number' || !Number.isInteger(travelers) || travelers < 1 || travelers > 50) {
      throw new BadRequestException('Add-on traveller count must be a whole number from 1 to 50');
    }
    if (seen.has(departureId)) {
      throw new BadRequestException('Each add-on must be a different departure from the rest of the booking');
    }
    seen.add(departureId);

    const selection =
      addon.selection && typeof addon.selection === 'object' && !Array.isArray(addon.selection)
        ? (addon.selection as Record<string, unknown>)
        : undefined;
    return { departureId, numberOfTravelers: travelers, selection };
  });
}

// Customer-facing fields — commission margin is internal, never shown to travellers
const CUSTOMER_SELECT = {
  id: true,
  parentBookingId: true, // add-ons are paid for through their main booking
  numberOfTravelers: true,
  totalAmount: true,
  totalCurrency: true,
  permitFeeAmount: true,
  permitFeeDays: true,
  status: true,
  contactEmail: true,
  contactPhone: true,
  notes: true,
  externalReference: true,
  holdExpiredAt: true,
  createdAt: true,
  departure: {
    select: {
      id: true,
      startDate: true,
      endDate: true,
      priceAmount: true,
      priceCurrency: true,
    },
  },
  package: {
    select: { id: true, title: true, slug: true, category: true, location: true },
  },
  flightDetails: true,
  busDetails: true,
  hotelDetails: true,
  addons: {
    select: {
      id: true,
      numberOfTravelers: true,
      totalAmount: true,
      totalCurrency: true,
      status: true,
      externalReference: true,
      holdExpiredAt: true,
      createdAt: true,
      package: {
        select: { id: true, title: true, slug: true, category: true, location: true },
      },
      departure: {
        select: {
          id: true,
          startDate: true,
          endDate: true,
          priceAmount: true,
          priceCurrency: true,
        },
      },
      flightDetails: true,
      busDetails: true,
      hotelDetails: true,
    },
  },
};

// Admin select also carries commission snapshot and user info
const ADMIN_SELECT = {
  id: true,
  userId: true,
  numberOfTravelers: true,
  totalAmount: true,
  totalCurrency: true,
  status: true,
  commissionPercent: true,
  commissionAmount: true,
  contactEmail: true,
  contactPhone: true,
  notes: true,
  externalReference: true,
  holdExpiredAt: true,
  createdAt: true,
  parentBookingId: true,
  discountAmount: true,
  permitFeeAmount: true,
  user: { select: { email: true, fullName: true } },
  payments: {
    select: { id: true, provider: true, status: true, amount: true, currency: true, createdAt: true },
    orderBy: { createdAt: 'desc' as const },
    take: 5,
  },
  departure: {
    select: {
      id: true,
      startDate: true,
      endDate: true,
      priceAmount: true,
      priceCurrency: true,
    },
  },
  package: {
    select: { id: true, title: true, slug: true, category: true, location: true },
  },
  flightDetails: true,
  busDetails: true,
  hotelDetails: true,
  addons: {
    select: {
      id: true,
      numberOfTravelers: true,
      totalAmount: true,
      totalCurrency: true,
      status: true,
      externalReference: true,
      holdExpiredAt: true,
      createdAt: true,
      package: {
        select: { id: true, title: true, slug: true, category: true, location: true },
      },
      departure: {
        select: {
          id: true,
          startDate: true,
          endDate: true,
          priceAmount: true,
          priceCurrency: true,
        },
      },
      flightDetails: true,
      busDetails: true,
      hotelDetails: true,
    },
  },
};

import { CacheInvalidationService } from '../common/cache-invalidation.service';
import { NotificationsService } from '../mail/notifications.service';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: SupplierAdapterRegistry,
    private readonly paymentsService: PaymentsService,
    private readonly promoService: PromoService,
    private readonly loyaltyService: LoyaltyService,
    private readonly cacheInvalidationService: CacheInvalidationService,
    private readonly notifications: NotificationsService,
  ) {}

  private resolveUnitPrice(
    pricingTier: CreateBookingDto['pricingTier'],
    departure: {
      priceAmount: number | null;
      priceCurrency: Currency | null;
      foreignPriceAmount: number | null;
    },
    pkg: {
      priceAmount: number;
      priceCurrency: Currency;
      foreignPriceAmount: number | null;
    },
  ): { amount: number; currency: Currency } {
    if (pricingTier === 'INTERNATIONAL') {
      const foreignAmount = departure.foreignPriceAmount ?? pkg.foreignPriceAmount;
      if (foreignAmount != null) {
        return { amount: foreignAmount, currency: Currency.USD };
      }

      const baseAmount = departure.priceAmount !== null ? departure.priceAmount : pkg.priceAmount;
      const baseCurrency = departure.priceAmount !== null
        ? (departure.priceCurrency ?? pkg.priceCurrency)
        : pkg.priceCurrency;

      if (baseCurrency === Currency.USD) {
        return { amount: baseAmount, currency: Currency.USD };
      }

      throw new BadRequestException(
        'International pricing is not configured for this departure',
      );
    }

    const amount = departure.priceAmount !== null ? departure.priceAmount : pkg.priceAmount;
    const currency = departure.priceAmount !== null
      ? (departure.priceCurrency ?? pkg.priceCurrency)
      : pkg.priceCurrency;

    return { amount, currency };
  }

  async create(userId: string, dto: CreateBookingDto) {
    // Validate add-ons before touching inventory: they arrive inside the free-form
    // `selection` object, so class-validator never sees them.
    const addons = parseAddons(dto.selection?.addons, dto.departureId);

    const booking = await this.prisma.$transaction(async (tx) => {
      // Load departure with package+supplier so we can snapshot commission
      const departure = await tx.departure.findUnique({
        where: { id: dto.departureId },
        include: {
          package: {
            include: { supplier: { select: { commissionPercent: true } } },
          },
        },
      });

      // A deactivated product stays hidden even if someone has a departure id for it.
      if (!departure || !departure.isActive || departure.package.isActive === false) {
        throw new NotFoundException('Departure not found or not available');
      }

      if (departure.startDate < new Date()) {
        throw new BadRequestException('Cannot book a departure date that has already passed');
      }

      // Atomic conditional update — only succeeds if enough slots remain.
      const updated = await tx.$executeRaw`
        UPDATE departures
        SET "bookedSlots" = "bookedSlots" + ${dto.numberOfTravelers}
        WHERE id = ${dto.departureId}
          AND "isActive" = true
          AND ("totalSlots" - "bookedSlots") >= ${dto.numberOfTravelers}
      `;

      if (updated === 0) {
        const available = departure.totalSlots - departure.bookedSlots;
        throw new ConflictException(
          `Only ${available} slot(s) available for this departure`,
        );
      }

      // Snapshot commission — these values must never be recomputed from live data
      const pkg = departure.package;
      const commissionPercent = pkg.commissionPercent ?? pkg.supplier.commissionPercent;
      const primaryPrice = this.resolveUnitPrice(dto.pricingTier ?? 'NEPALI', departure, pkg);
      const pricePerPerson = primaryPrice.amount;

      // Permit fee: always in NPR paisa, only added to NPR bookings.
      // Number of permit days is derived from the departure date range at booking time.
      const permitDays = pkg.permitFeePerDayAmount
        ? Math.max(1, Math.round(
            (departure.endDate.getTime() - departure.startDate.getTime()) / (24 * 60 * 60 * 1000),
          ))
        : 0;
      const permitFeeAmount = pkg.permitFeePerDayAmount && primaryPrice.currency === Currency.NPR
        ? pkg.permitFeePerDayAmount * permitDays * dto.numberOfTravelers
        : 0;
      const permitFeeDays = permitFeeAmount > 0 ? permitDays : 0;

      const subtotal = pricePerPerson * dto.numberOfTravelers + permitFeeAmount;

      // Promo code: validate and compute discount (server-side only, never trust client amount)
      let discountAmount = 0;
      let promoCodeId: string | null = null;
      if (dto.promoCode) {
        const promo = await this.promoService.applyCode(dto.promoCode, subtotal, primaryPrice.currency, tx);
        discountAmount = promo.discount;
        promoCodeId    = promo.promoCodeId;
      }

      // Loyalty redemption: validated server-side against live balance
      let loyaltyDiscountPaisa = 0;
      const pointsToRedeem = dto.loyaltyPointsToRedeem ?? 0;
      if (pointsToRedeem > 0 && primaryPrice.currency === Currency.NPR) {
        const preview = await this.loyaltyService.previewRedemption(userId, pointsToRedeem);
        loyaltyDiscountPaisa = preview.discountPaisa;
      }

      const totalAmount = Math.max(0, subtotal - discountAmount - loyaltyDiscountPaisa);
      const commissionAmount = Math.round((totalAmount * commissionPercent) / 100);

      const externalCategories: ServiceCategory[] = [ServiceCategory.FLIGHT, ServiceCategory.HOTEL, ServiceCategory.BUS];
      const isExternalCategory = externalCategories.includes(pkg.category);

      let status: BookingStatus = BookingStatus.PENDING;
      let externalReference: string | null = null;
      let holdExpiredAt: Date | null = null;

      if (isExternalCategory) {
        const adapter = this.registry.get(pkg.category);
        if (adapter) {
          try {
            const holdResult = await adapter.hold(dto.selection || {});
            status = BookingStatus.HELD;
            externalReference = holdResult.holdRef;
            holdExpiredAt = holdResult.expiry;
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Supplier hold failed';
            throw new BadRequestException(`Failed to hold inventory: ${msg}`);
          }
        } else {
          if (process.env.NODE_ENV === 'production') {
            throw new ServiceUnavailableException('Supplier inventory is unavailable');
          }
          status = BookingStatus.HELD;
          externalReference = `MOCK_HOLD_REF_${Date.now()}`;
          holdExpiredAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
        }
      }

      const booking = await tx.booking.create({
        data: {
          userId,
          packageId: pkg.id,
          departureId: dto.departureId,
          numberOfTravelers: dto.numberOfTravelers,
          totalAmount,
          totalCurrency: primaryPrice.currency,
          status,
          commissionPercent,
          commissionAmount,
          permitFeeAmount,
          permitFeeDays,
          promoCodeId,
          discountAmount,
          contactEmail: dto.contactEmail,
          contactPhone: dto.contactPhone,
          notes: dto.notes,
          externalReference,
          holdExpiredAt,
        },
        select: { id: true },
      });

      // Record loyalty redemption inside the transaction so points and booking are atomic
      if (pointsToRedeem > 0 && loyaltyDiscountPaisa > 0) {
        await this.loyaltyService.recordRedemption(
          tx as unknown as PrismaService,
          userId,
          booking.id,
          pointsToRedeem,
        );
      }

      // 4. Create primary category details
      await this.createCategoryDetails(
        tx,
        booking.id,
        pkg.category,
        dto.numberOfTravelers,
        dto.selection,
        dto.departureId
      );

      // 5. Create add-on bookings if present in selection
      if (addons.length > 0) {
        for (const addon of addons) {
          const addonDep = await tx.departure.findUnique({
            where: { id: addon.departureId },
            include: {
              package: {
                include: { supplier: true },
              },
            },
          });
          if (!addonDep || !addonDep.isActive || addonDep.package.isActive === false) {
            throw new NotFoundException(`Add-on departure not found or not available`);
          }
          if (addonDep.startDate < new Date()) {
            throw new BadRequestException(`${addonDep.package.title} has already departed on that date`);
          }

          // Atomic conditional update — check + increment slots
          const updatedAddon = await tx.$executeRaw`
            UPDATE departures
            SET "bookedSlots" = "bookedSlots" + ${addon.numberOfTravelers}
            WHERE id = ${addon.departureId}
              AND "isActive" = true
              AND ("totalSlots" - "bookedSlots") >= ${addon.numberOfTravelers}
          `;

          if (updatedAddon === 0) {
            const available = addonDep.totalSlots - addonDep.bookedSlots;
            throw new ConflictException(
              `Only ${available} slot(s) available for add-on ${addonDep.package.title}`,
            );
          }

          const addonPkg = addonDep.package;
          const addonCommPercent = addonPkg.commissionPercent ?? addonPkg.supplier.commissionPercent;
          const addonPrice = this.resolveUnitPrice(dto.pricingTier ?? 'NEPALI', addonDep, addonPkg);
          if (addonPrice.currency !== primaryPrice.currency) {
            throw new BadRequestException(
              `Cannot combine ${addonPrice.currency} add-on pricing with a ${primaryPrice.currency} booking`,
            );
          }
          const addonPricePerPerson = addonPrice.amount;
          const addonTotalAmount = addonPricePerPerson * addon.numberOfTravelers;
          const addonCommAmount = Math.round((addonTotalAmount * addonCommPercent) / 100);

          const externalCats: ServiceCategory[] = [ServiceCategory.FLIGHT, ServiceCategory.HOTEL, ServiceCategory.BUS];
          const isAddonExternal = externalCats.includes(addonPkg.category);

          let addonStatus: BookingStatus = BookingStatus.PENDING;
          let addonExtRef: string | null = null;
          let addonHoldExpiry: Date | null = null;

          if (isAddonExternal) {
            const adapter = this.registry.get(addonPkg.category);
            if (adapter) {
              try {
                const holdResult = await adapter.hold(addon.selection || {});
                addonStatus = BookingStatus.HELD;
                addonExtRef = holdResult.holdRef;
                addonHoldExpiry = holdResult.expiry;
              } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : 'Supplier hold failed';
                throw new BadRequestException(`Failed to hold add-on inventory: ${msg}`);
              }
            } else {
              if (process.env.NODE_ENV === 'production') {
                throw new ServiceUnavailableException('Add-on supplier inventory is unavailable');
              }
              addonStatus = BookingStatus.HELD;
              addonExtRef = `MOCK_HOLD_REF_${Date.now()}`;
              addonHoldExpiry = new Date(Date.now() + 10 * 60 * 1000);
            }
          }

          // Create the addon booking linked to parent
          const addonBooking = await tx.booking.create({
            data: {
              userId,
              packageId: addonPkg.id,
              departureId: addon.departureId,
              numberOfTravelers: addon.numberOfTravelers,
              totalAmount: addonTotalAmount,
              totalCurrency: addonPrice.currency,
              status: addonStatus,
              commissionPercent: addonCommPercent,
              commissionAmount: addonCommAmount,
              contactEmail: dto.contactEmail,
              contactPhone: dto.contactPhone,
              notes: dto.notes,
              externalReference: addonExtRef,
              holdExpiredAt: addonHoldExpiry,
              parentBookingId: booking.id,
            },
          });

          // Create category details for the addon
          await this.createCategoryDetails(
            tx,
            addonBooking.id,
            addonPkg.category,
            addon.numberOfTravelers,
            addon.selection,
            addon.departureId
          );
        }
      }

      const createdBooking = await tx.booking.findUnique({
        where: { id: booking.id },
        select: CUSTOMER_SELECT,
      });

      return createdBooking;
    });

    await this.cacheInvalidationService.invalidateCatalog(booking?.package?.slug);
    return booking;
  }

  private async createCategoryDetails(
    tx: any,
    bookingId: string,
    category: ServiceCategory,
    numberOfTravelers: number,
    selection: any,
    departureId: string,
  ) {
    if (category === ServiceCategory.FLIGHT) {
      const optionParts = selection?.optionRef?.split('_') || [];
      const airline = selection?.airline || (optionParts.length >= 2 ? optionParts[1] : null);
      const flightNumbers = selection?.flightNumbers || (optionParts.length >= 3 ? [optionParts[2]] : []);

      await tx.flightDetails.create({
        data: {
          bookingId,
          airline,
          flightNumbers,
          cabin: selection?.cabinClass || selection?.cabin || (optionParts.length >= 5 ? optionParts[5] : null),
          fareBreakdown: selection?.fareBreakdown ? (selection.fareBreakdown as Prisma.InputJsonValue) : Prisma.JsonNull,
          segments: selection?.segments ? (selection.segments as Prisma.InputJsonValue) : Prisma.JsonNull,
          passports: selection?.passengers ? (selection.passengers as Prisma.InputJsonValue) : Prisma.JsonNull,
        },
      });
    }

    if (category === ServiceCategory.HOTEL) {
      const optionParts = selection?.optionRef?.split('_') || [];
      const property = selection?.property || (optionParts.length >= 2 ? optionParts[1] : null);
      const roomType = selection?.roomType || (optionParts.length >= 3 ? optionParts[2] : null);

      let checkInDate: Date | null = null;
      let checkOutDate: Date | null = null;
      let nights = 1;

      if (selection?.checkIn) {
        checkInDate = new Date(selection.checkIn);
      }
      if (selection?.checkOut) {
        checkOutDate = new Date(selection.checkOut);
      }
      if (checkInDate && checkOutDate) {
        nights = Math.max(1, Math.round((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)));
      }

      await tx.hotelDetails.create({
        data: {
          bookingId,
          property,
          roomType,
          checkIn: checkInDate,
          checkOut: checkOutDate,
          nights,
          guestNames: selection?.guestNames || [],
          boardType: selection?.boardType || null,
          cancellationPolicy: selection?.cancellationPolicy || null,
        },
      });
    }

    if (category === ServiceCategory.BUS) {
      const optionParts = selection?.optionRef?.split('_') || [];
      const operatorRef = selection?.operatorName || (optionParts.length >= 2 ? optionParts[1] : null);
      const busClass = selection?.busClass || null;

      const seatNumbers = selection?.seatNumbers || [];
      if (seatNumbers.length === 0) {
        throw new BadRequestException('At least one seat must be selected');
      }
      if (seatNumbers.length !== numberOfTravelers) {
        throw new BadRequestException(
          `Number of travelers (${numberOfTravelers}) must match number of selected seats (${seatNumbers.length})`
        );
      }

      // Concurrency-safe seat reservation check:
      for (const seat of seatNumbers) {
        try {
          await tx.busSeatReservation.create({
            data: {
              departureId,
              bookingId,
              seatNumber: seat,
            },
          });
        } catch (error: any) {
          if (error.code === 'P2002') {
            throw new ConflictException(`Seat(s) already reserved: ${seat}`);
          }
          throw error;
        }
      }

      let travelDateTime: Date | null = null;
      if (selection?.travelDateTime) {
        travelDateTime = new Date(selection.travelDateTime);
      } else if (selection?.departureTime) {
        travelDateTime = new Date(selection.departureTime);
      }

      await tx.busDetails.create({
        data: {
          bookingId,
          operatorRef,
          seatNumbers,
          boardingPoint: selection?.boardingPoint || null,
          dropoffPoint: selection?.dropoffPoint || null,
          busClass,
          travelDateTime,
        },
      });
    }
  }

  findAllForUser(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: CUSTOMER_SELECT,
    });
  }

  async findOne(id: string, requesterId: string, requesterRole: UserRole) {
    const row = await this.prisma.booking.findUnique({
      where: { id },
      select: { userId: true, ...CUSTOMER_SELECT },
    });
    if (!row) throw new NotFoundException('Booking not found');
    if (requesterRole !== UserRole.ADMIN && row.userId !== requesterId) {
      throw new ForbiddenException('Access denied');
    }
    const { userId: _uid, ...booking } = row;
    return booking;
  }

  async cancel(id: string, requesterId: string, requesterRole: UserRole) {
    const row = await this.prisma.booking.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        numberOfTravelers: true,
        departureId: true,
        externalReference: true,
        package: { select: { category: true } },
        addons: {
          select: {
            id: true,
            status: true,
            numberOfTravelers: true,
            departureId: true,
            externalReference: true,
            package: { select: { category: true } },
          },
        },
        payments: {
          where: { status: { in: [PaymentStatus.PENDING, PaymentStatus.PROCESSING, PaymentStatus.PAID] } },
          select: { id: true, status: true },
        },
      },
    });
    if (!row) throw new NotFoundException('Booking not found');
    if (requesterRole !== UserRole.ADMIN && row.userId !== requesterId) {
      throw new ForbiddenException('Access denied');
    }

    if (row.payments.some((payment) => payment.status === PaymentStatus.PROCESSING)) {
      throw new ConflictException('Payment is being verified; try again shortly');
    }

    const paidPayments = row.payments.filter((payment) => payment.status === PaymentStatus.PAID);
    const isPaid = paidPayments.length > 0 || row.status === BookingStatus.CONFIRMED;

    const cancellable: BookingStatus[] = [
      BookingStatus.PENDING,
      BookingStatus.HELD,
      BookingStatus.CONFIRMED,
    ];

    if (!cancellable.includes(row.status)) {
      throw new BadRequestException(
        `Booking with status "${row.status}" cannot be cancelled`,
      );
    }

    if (row.status === BookingStatus.CONFIRMED && requesterRole !== UserRole.ADMIN) {
      throw new BadRequestException(
        'This booking has already been confirmed with the supplier. Please contact support to request a cancellation.',
      );
    }

    // Process refunds for paid payments first
    for (const payment of paidPayments) {
      await this.paymentsService.refund(payment.id);
    }

    const bookingsToCancel = [row, ...row.addons];
    const targetStatus = isPaid ? BookingStatus.REFUNDED : BookingStatus.CANCELLED;

    await this.prisma.$transaction(async (tx) => {
      for (const booking of bookingsToCancel) {
        const changed = await tx.booking.updateMany({
          where: { id: booking.id, status: { in: cancellable } },
          data: { status: targetStatus },
        });
        if (changed.count !== 1) {
          throw new ConflictException('Booking status changed; refresh and try again');
        }
        await tx.departure.update({
          where: { id: booking.departureId },
          data: { bookedSlots: { decrement: booking.numberOfTravelers } },
        });
        
        // Release seat reservations for this booking
        await tx.busSeatReservation.deleteMany({
          where: { bookingId: booking.id },
        });
      }
      await tx.payment.updateMany({
        where: { bookingId: row.id, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.FAILED },
      });
    });

    for (const booking of bookingsToCancel) {
      const adapter = this.registry.get(booking.package.category);
      if (adapter && booking.externalReference) {
        try {
          await adapter.cancel(booking.externalReference);
        } catch (error) {
          this.logger.error(`Supplier cancellation failed for booking ${booking.id}: ${error}`);
        }
      }
    }

    return this.findOne(id, requesterId, requesterRole);
  }

  // Admin: list all bookings
  findAll() {
    return this.prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      select: ADMIN_SELECT,
    });
  }

  // Admin: PENDING → CONFIRMED
  async confirm(id: string) {
    const row = await this.prisma.booking.findUnique({
      where: { id },
      select: { status: true },
    });
    if (!row) throw new NotFoundException('Booking not found');
    if (row.status !== BookingStatus.PENDING) {
      throw new BadRequestException(`Only PENDING bookings can be confirmed (current: ${row.status})`);
    }
    const confirmed = await this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CONFIRMED },
      select: ADMIN_SELECT,
    });
    void this.notifications.bookingConfirmed(id);
    return confirmed;
  }

  // Admin: CONFIRMED → COMPLETED + loyalty award (idempotent)
  async complete(id: string) {
    const row = await this.prisma.booking.findUnique({
      where: { id },
      select: { status: true, userId: true },
    });
    if (!row) throw new NotFoundException('Booking not found');
    if (row.status !== BookingStatus.CONFIRMED) {
      throw new BadRequestException(`Only CONFIRMED bookings can be completed (current: ${row.status})`);
    }

    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.update({
        where: { id },
        data: { status: BookingStatus.COMPLETED },
        select: ADMIN_SELECT,
      });

      // Award loyalty points — @@unique([referenceType, referenceId]) makes this
      // idempotent: a second call throws P2002 which we silently swallow.
      try {
        await tx.loyaltyTransaction.create({
          data: {
            userId: row.userId,
            bookingId: id,
            points: LOYALTY_POINTS_PER_BOOKING,
            referenceType: 'BOOKING',
            referenceId: id,
            description: `Earned ${LOYALTY_POINTS_PER_BOOKING} pts for completing booking`,
          },
        });
      } catch (e: unknown) {
        const pe = e as Prisma.PrismaClientKnownRequestError;
        if (pe.code !== 'P2002') throw e;
        // P2002 = unique violation → already awarded, safe to continue
      }

      return booking;
    });
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async releaseExpiredHolds() {
    const now = new Date();
    const expiredBookings = await this.prisma.booking.findMany({
      where: {
        status: BookingStatus.HELD,
        holdExpiredAt: { lt: now },
      },
      select: {
        id: true,
        departureId: true,
        numberOfTravelers: true,
        externalReference: true,
        package: {
          select: {
            category: true,
          },
        },
      },
    });

    if (expiredBookings.length === 0) return;

    for (const booking of expiredBookings) {
      try {
        const released = await this.prisma.$transaction(async (tx) => {
          const changed = await tx.booking.updateMany({
            where: { id: booking.id, status: BookingStatus.HELD },
            data: { status: BookingStatus.CANCELLED },
          });
          if (changed.count !== 1) return false;

          // Release slots back
          await tx.departure.update({
            where: { id: booking.departureId },
            data: { bookedSlots: { decrement: booking.numberOfTravelers } },
          });

          // Release seat reservations for this booking
          await tx.busSeatReservation.deleteMany({
            where: { bookingId: booking.id },
          });
          return true;
        });
        if (!released) continue;

        // Call supplier release if adapter is registered
        const adapter = this.registry.get(booking.package.category);
        if (adapter && booking.externalReference) {
          try {
            await adapter.cancel(booking.externalReference);
          } catch (adapterErr) {
            this.logger.error(`Failed to cancel supplier hold for booking ${booking.id}: ${adapterErr}`);
          }
        }
      } catch (err) {
        this.logger.error(`Failed to release hold for booking ${booking.id}: ${err}`);
      }
    }
  }

  // Admin: hard-delete a booking and orphan its payment/loyalty rows
  async adminDelete(id: string) {
    const row = await this.prisma.booking.findUnique({
      where: { id },
      select: { id: true, status: true, numberOfTravelers: true, departureId: true },
    });
    if (!row) throw new NotFoundException('Booking not found');

    return this.prisma.$transaction(async (tx) => {
      // Restore slots for active bookings being force-deleted
      if (['PENDING', 'CONFIRMED', 'HELD'].includes(row.status)) {
        await tx.departure.update({
          where: { id: row.departureId },
          data: { bookedSlots: { decrement: row.numberOfTravelers } },
        });
      }
      // Orphan FK references so the delete doesn't fail
      await tx.payment.updateMany({ where: { bookingId: id }, data: { bookingId: null } });
      await tx.loyaltyTransaction.updateMany({ where: { bookingId: id }, data: { bookingId: null } });
      await tx.booking.updateMany({ where: { parentBookingId: id }, data: { parentBookingId: null } });
      await tx.booking.delete({ where: { id } });
      return { deleted: true };
    });
  }
}
