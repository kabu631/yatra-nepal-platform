import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { BookingStatus, Currency, PaymentProvider, PaymentStatus, Prisma, ServiceCategory } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { IPaymentProvider, InitiateResult } from './interfaces/payment-provider.interface';
import { FakeProvider } from './providers/fake.provider';
import { EsewaProvider } from './providers/esewa.provider';
import { KhaltiProvider } from './providers/khalti.provider';
import { ConnectIpsProvider } from './providers/connectips.provider';
import { StripeProvider } from './providers/stripe.provider';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { SupplierAdapterRegistry } from '../suppliers/supplier-adapter-registry.service';
import { NotificationsService } from '../mail/notifications.service';

/** Gateways that only settle in Nepali rupees. */
const NPR_ONLY_PROVIDERS: PaymentProvider[] = [PaymentProvider.ESEWA, PaymentProvider.KHALTI, PaymentProvider.CONNECTIPS];

/**
 * How long an unfinished attempt blocks a new one when its gateway can't cancel it.
 * Long enough that a gateway session can't still be paid after we've moved on.
 */
export const PAYMENT_RETRY_WINDOW_MS = 60 * 60 * 1000;

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly fakeProvider: FakeProvider,
    private readonly esewaProvider: EsewaProvider,
    private readonly khaltiProvider: KhaltiProvider,
    private readonly connectIpsProvider: ConnectIpsProvider,
    private readonly stripeProvider: StripeProvider,
    private readonly registry: SupplierAdapterRegistry,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Called when a new payment is requested while an earlier one is open. A paid or
   * verifying attempt always blocks; an unfinished one is retired if its gateway can
   * cancel it, or once it is too old to still be paid.
   */
  private async releaseAbandonedAttempt(existing: {
    id: string;
    status: PaymentStatus;
    provider: PaymentProvider;
    providerReference: string | null;
    createdAt: Date;
    amount: number;
    currency: Currency;
  }) {
    if (existing.status === PaymentStatus.PAID) throw new ConflictException('This booking is already paid');
    if (existing.status === PaymentStatus.PROCESSING) {
      throw new ConflictException('A payment for this booking is being confirmed — please wait a moment');
    }

    const gateway = this.getProviderOrNull(existing.provider);
    let released = false;
    if (existing.providerReference && gateway?.cancel) {
      released = await gateway.cancel(existing.providerReference).catch(() => false);
    }
    if (!released) {
      const ageMs = Date.now() - existing.createdAt.getTime();
      if (ageMs < PAYMENT_RETRY_WINDOW_MS) {
        const waitMin = Math.ceil((PAYMENT_RETRY_WINDOW_MS - ageMs) / 60_000);
        throw new ConflictException(
          `A payment for this booking was started ${Math.max(1, Math.floor(ageMs / 60_000))} min ago. If you finished it, it will be confirmed shortly; if you closed the payment page, you can start a new payment in ${waitMin} min.`,
        );
      }
    }

    const retired = await this.prisma.payment.updateMany({
      where: { id: existing.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED },
    });
    if (retired.count !== 1) throw new ConflictException('A payment for this booking is already in progress');
    await this.prisma.paymentEvent.create({
      data: { paymentId: existing.id, eventType: 'SUPERSEDED', amount: existing.amount, currency: existing.currency },
    });
  }

  /** Like getProvider, but never throws (used for bookkeeping on old attempts). */
  private getProviderOrNull(provider: PaymentProvider): IPaymentProvider | null {
    try {
      return this.getProvider(provider);
    } catch {
      return null;
    }
  }

  private getProvider(provider: PaymentProvider): IPaymentProvider {
    switch (provider) {
      case PaymentProvider.ESEWA:       return this.esewaProvider;
      case PaymentProvider.KHALTI:      return this.khaltiProvider;
      case PaymentProvider.CONNECTIPS:  return this.connectIpsProvider;
      case PaymentProvider.STRIPE:      return this.stripeProvider;
      case PaymentProvider.FAKE:
        if (process.env.NODE_ENV === 'production' && process.env.ENABLE_FAKE_PAYMENTS !== 'true') {
          throw new BadRequestException('The test payment provider is disabled');
        }
        return this.fakeProvider;
      default:
        throw new BadRequestException(`Provider "${provider}" is not supported`);
    }
  }

  async initiate(userId: string, dto: InitiatePaymentDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      select: {
        id: true,
        userId: true,
        status: true,
        totalAmount: true,
        totalCurrency: true,
        addons: {
          select: {
            id: true,
            totalAmount: true,
            totalCurrency: true,
            status: true,
          },
        },
      },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenException('Access denied');
    if (booking.status !== BookingStatus.PENDING && booking.status !== BookingStatus.HELD) {
      throw new BadRequestException(
        `Cannot initiate payment — booking is ${booking.status}`,
      );
    }

    const addons = booking.addons ?? [];
    const invalidAddon = addons.find(
      (addon) => addon.status !== BookingStatus.PENDING && addon.status !== BookingStatus.HELD
    );
    if (invalidAddon) {
      throw new BadRequestException(
        `Cannot initiate payment — add-on booking ${invalidAddon.id} is ${invalidAddon.status}`
      );
    }

    // Consolidated total amount calculation
    const mixedCurrencyAddon = addons.find((addon) => addon.totalCurrency !== booking.totalCurrency);
    if (mixedCurrencyAddon) {
      throw new BadRequestException('All items in one payment must use the same currency');
    }
    const addonsAmount = addons.reduce((sum, addon) => sum + addon.totalAmount, 0);
    const consolidatedAmount = booking.totalAmount + addonsAmount;

    // Wallets and ConnectIPS settle in rupees only. Sending them a USD amount (in cents)
    // would charge the same number of paisa — about 1% of the real price.
    if (NPR_ONLY_PROVIDERS.includes(dto.provider) && booking.totalCurrency !== Currency.NPR) {
      throw new BadRequestException(
        'eSewa, Khalti and ConnectIPS accept Nepali rupees only — please pay by card for bookings in US dollars.',
      );
    }

    // Guard against double-payment, while still letting travellers retry an attempt
    // they abandoned at the gateway.
    const existing = await this.prisma.payment.findFirst({
      where: {
        bookingId: dto.bookingId,
        status: { in: [PaymentStatus.PENDING, PaymentStatus.PROCESSING, PaymentStatus.PAID] },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, status: true, provider: true, providerReference: true, createdAt: true, amount: true, currency: true },
    });
    if (existing) await this.releaseAbandonedAttempt(existing);

    const provider = this.getProvider(dto.provider);
    let payment: {
      id: string;
      status: PaymentStatus;
      amount: number;
      currency: Currency;
      providerReference: string | null;
    };

    try {
      payment = await this.prisma.$transaction(async (tx) => {
        // Enforce database-level uniqueness lock via unique idempotency key
        const pay = await tx.payment.create({
          data: {
            payableType: 'BOOKING',
            payableId: booking.id,
            bookingId: booking.id,
            provider: dto.provider,
            status: PaymentStatus.PENDING,
            amount: consolidatedAmount,
            currency: booking.totalCurrency,
            providerReference: null,
            // One key per attempt number: two simultaneous "Pay" clicks compute the same
            // key, so only one attempt can be created.
            idempotencyKey: `pay_init_${booking.id}_${await tx.payment.count({ where: { bookingId: booking.id } })}`,
            metadata: Prisma.JsonNull,
          },
          select: { id: true, status: true, amount: true, currency: true, providerReference: true },
        });

        // Track immutable event
        await tx.paymentEvent.create({
          data: {
            paymentId: pay.id,
            eventType: 'INITIATED',
            amount: consolidatedAmount,
            currency: booking.totalCurrency,
          },
        });

        return pay;
      });
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A payment is already in progress for this booking');
      }
      throw error;
    }

    let result: InitiateResult;
    try {
      result = await provider.initiate({
        bookingId: booking.id,
        amount: consolidatedAmount,
        currency: booking.totalCurrency,
      });

      payment = await this.prisma.$transaction(async (tx) => {
        const pay = await tx.payment.update({
          where: { id: payment.id },
          data: {
            providerReference: result.providerReference,
            metadata: result.metadata
              ? (result.metadata as Prisma.InputJsonValue)
              : Prisma.JsonNull,
          },
          select: { id: true, status: true, amount: true, currency: true, providerReference: true },
        });

        await tx.paymentEvent.create({
          data: {
            paymentId: pay.id,
            eventType: 'PROVIDER_INITIATED',
            amount: consolidatedAmount,
            currency: booking.totalCurrency,
            providerReference: result.providerReference,
          },
        });

        return pay;
      });
    } catch (error) {
      await this.prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        await tx.paymentEvent.create({
          data: {
            paymentId: payment.id,
            eventType: 'INITIATION_FAILED',
            amount: consolidatedAmount,
            currency: booking.totalCurrency,
          },
        });
      });
      throw error;
    }

    return {
      paymentId: payment.id,
      providerReference: payment.providerReference,
      redirectUrl: result.redirectUrl ?? null,
      submitUrl: result.submitUrl ?? null,
      formData: result.formData ?? null,
      metadata: result.metadata ?? null,
    };
  }

  async verify(userId: string, dto: VerifyPaymentDto) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: dto.paymentId },
      include: {
        booking: {
          select: {
            id: true,
            userId: true,
            departureId: true,
            numberOfTravelers: true,
            status: true,
            externalReference: true,
            package: {
              select: {
                category: true,
              },
            },
            addons: {
              select: {
                id: true,
                departureId: true,
                numberOfTravelers: true,
                status: true,
                externalReference: true,
                package: {
                  select: {
                    category: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!payment) throw new NotFoundException('Payment not found');
    if (!payment.booking || payment.booking.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }
    if (payment.status === PaymentStatus.PAID) {
      throw new ConflictException('Payment is already verified');
    }
    if (payment.status === PaymentStatus.FAILED) {
      throw new BadRequestException('Payment has already failed');
    }
    if (payment.status === PaymentStatus.PROCESSING) {
      throw new ConflictException('Payment verification is already in progress');
    }

    if (!payment.providerReference) {
      throw new BadRequestException('Payment provider reference is missing');
    }
    const isFakeFailure = payment.provider === PaymentProvider.FAKE
      && process.env.NODE_ENV !== 'production'
      && dto.providerReference === `FAIL_${payment.providerReference}`;
    
    if (dto.providerReference !== payment.providerReference && !isFakeFailure) {
      throw new BadRequestException('Payment reference does not match this payment');
    }

    // Atomic conditional state change to claim processing lock
    const claimed = await this.prisma.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.PROCESSING },
    });
    if (claimed.count !== 1) {
      throw new ConflictException('Payment verification is already in progress');
    }

    await this.prisma.paymentEvent.create({
      data: {
        paymentId: payment.id,
        eventType: 'VERIFYING',
        amount: payment.amount,
        currency: payment.currency,
        providerReference: dto.providerReference,
      },
    });

    const provider = this.getProvider(payment.provider);
    const result = await provider.verify({
      providerReference: isFakeFailure ? dto.providerReference : payment.providerReference,
      amount: payment.amount,
      currency: payment.currency,
      bookingId: payment.booking.id,
      extraData: dto.data,
    });

    if (!result.success && result.retryable) {
      await this.prisma.$transaction(async (tx) => {
        await tx.payment.updateMany({
          where: { id: payment.id, status: PaymentStatus.PROCESSING },
          data: {
            status: PaymentStatus.PENDING,
            metadata: { verificationPending: result.message } as Prisma.InputJsonValue,
          },
        });
        await tx.paymentEvent.create({
          data: {
            paymentId: payment.id,
            eventType: 'RETRYABLE_PENDING',
            amount: payment.amount,
            currency: payment.currency,
            providerReference: dto.providerReference,
            metadata: { verificationPending: result.message } as Prisma.InputJsonValue,
          },
        });
      });
      throw new ServiceUnavailableException(
        result.message ?? 'Payment status is still pending; please retry shortly',
      );
    }

    if (result.success) {
      const booking = payment.booking;
      const allBookings = [booking, ...(booking.addons || [])];
      const confirmationResults: {
        booking: any;
        success: boolean;
        externalRef?: string;
        error?: string;
      }[] = [];

      for (const b of allBookings) {
        const externalCats: ServiceCategory[] = [ServiceCategory.FLIGHT, ServiceCategory.HOTEL, ServiceCategory.BUS];
        const isExternalCategory = externalCats.includes(b.package.category);

        if (isExternalCategory) {
          const adapter = this.registry.get(b.package.category);
          if (adapter) {
            try {
              const confirmResult = await adapter.confirm(b.externalReference!, payment.providerReference || payment.id);
              const externalRef = typeof confirmResult === 'string'
                ? confirmResult
                : (confirmResult as any).referenceId ||
                  (confirmResult as any).pnr ||
                  (confirmResult as any).voucherNo ||
                  (confirmResult as any).ticketNo ||
                  JSON.stringify(confirmResult);

              confirmationResults.push({
                booking: b,
                success: true,
                externalRef,
              });
            } catch (err: unknown) {
              const confirmError = err instanceof Error ? err.message : 'Supplier confirmation failed';
              confirmationResults.push({
                booking: b,
                success: false,
                error: confirmError,
              });
            }
          } else {
            const production = process.env.NODE_ENV === 'production';
            this.logger.warn(`No adapter registered for external category ${b.package.category}.`);
            confirmationResults.push({
              booking: b,
              success: !production,
              externalRef: production ? undefined : `MOCK_EXT_REF_${b.id}`,
              error: production ? 'Supplier adapter is unavailable' : undefined,
            });
          }
        } else {
          confirmationResults.push({
            booking: b,
            success: true,
          });
        }
      }

      const allSucceeded = confirmationResults.every((r) => r.success);

      if (allSucceeded) {
        await this.prisma.$transaction(async (tx) => {
          const updated = await tx.payment.updateMany({
            where: { id: payment.id, status: PaymentStatus.PROCESSING },
            data: {
              status: PaymentStatus.PAID,
              providerReference: dto.providerReference,
            },
          });
          if (updated.count !== 1) {
            throw new ConflictException('Payment status has changed. Operation aborted.');
          }

          await tx.paymentEvent.create({
            data: {
              paymentId: payment.id,
              eventType: 'SUCCESS',
              amount: payment.amount,
              currency: payment.currency,
              providerReference: dto.providerReference,
            },
          });

          await tx.auditLog.create({
            data: {
              userId,
              action: 'PAYMENT_SUCCESS',
              metadata: { paymentId: payment.id, amount: payment.amount, provider: payment.provider } as any,
            },
          });

          for (const res of confirmationResults) {
            const b = res.booking;
            const ref = res.externalRef || b.externalReference;
            await tx.booking.update({
              where: { id: b.id },
              data: {
                status: BookingStatus.CONFIRMED,
                externalReference: ref,
              },
            });

            if (b.package.category === ServiceCategory.FLIGHT) {
              await tx.flightDetails.update({
                where: { bookingId: b.id },
                data: { pnrRef: ref },
              });
            }
            if (b.package.category === ServiceCategory.HOTEL) {
              await tx.hotelDetails.update({
                where: { bookingId: b.id },
                data: { voucherRef: ref },
              });
            }
            if (b.package.category === ServiceCategory.BUS) {
              await tx.busDetails.update({
                where: { bookingId: b.id },
                data: { ticketRef: ref },
              });
            }
          }
        });

        void this.notifications.bookingConfirmed(payment.booking.id);
        return { status: 'SUCCESS', message: 'Payment verified — all bookings confirmed' };
      } else {
        const failedDetails = confirmationResults
          .filter((r) => !r.success)
          .map((r) => `${r.booking.package.category} (ID: ${r.booking.id}) failed: ${r.error}`)
          .join(', ');

        await this.prisma.$transaction(async (tx) => {
          const updated = await tx.payment.updateMany({
            where: { id: payment.id, status: PaymentStatus.PROCESSING },
            data: {
              status: PaymentStatus.PAID,
              providerReference: dto.providerReference,
              metadata: { confirmFailure: failedDetails } as Prisma.InputJsonValue,
            },
          });
          if (updated.count !== 1) {
            throw new ConflictException('Payment status has changed. Operation aborted.');
          }

          await tx.paymentEvent.create({
            data: {
              paymentId: payment.id,
              eventType: 'PARTIAL_SUCCESS_CONFIRM_FAILED',
              amount: payment.amount,
              currency: payment.currency,
              providerReference: dto.providerReference,
              metadata: { confirmFailure: failedDetails } as Prisma.InputJsonValue,
            },
          });

          await tx.auditLog.create({
            data: {
              userId,
              action: 'PAYMENT_PARTIAL_SUCCESS',
              metadata: { paymentId: payment.id, error: failedDetails } as any,
            },
          });

          for (const b of allBookings) {
            await tx.booking.update({
              where: { id: b.id },
              data: { status: BookingStatus.FAILED_AFTER_PAYMENT },
            });
          }
        });

        try {
          const refundRes = await provider.refund({
            providerReference: dto.providerReference,
            amount: payment.amount,
          });

          if (refundRes.success) {
            await this.prisma.$transaction(async (tx) => {
              const updated = await tx.payment.updateMany({
                where: { id: payment.id, status: PaymentStatus.PAID },
                data: {
                  status: PaymentStatus.REFUNDED,
                  metadata: {
                    confirmFailure: failedDetails,
                    refundResponse: refundRes.metadata,
                  } as Prisma.InputJsonValue,
                },
              });
              if (updated.count !== 1) {
                throw new ConflictException('Payment status has changed. Operation aborted.');
              }

              await tx.paymentEvent.create({
                data: {
                  paymentId: payment.id,
                  eventType: 'REFUNDED',
                  amount: payment.amount,
                  currency: payment.currency,
                  providerReference: dto.providerReference,
                  metadata: { refundResponse: refundRes.metadata } as Prisma.InputJsonValue,
                },
              });

              await tx.auditLog.create({
                data: {
                  userId,
                  action: 'PAYMENT_REFUNDED',
                  metadata: { paymentId: payment.id, amount: payment.amount } as any,
                },
              });

              for (const b of allBookings) {
                await tx.booking.update({
                  where: { id: b.id },
                  data: { status: BookingStatus.REFUNDED },
                });

                await tx.departure.update({
                  where: { id: b.departureId },
                  data: { bookedSlots: { decrement: b.numberOfTravelers } },
                });

                await tx.busSeatReservation.deleteMany({
                  where: { bookingId: b.id },
                });
              }
            });
            return {
              status: 'FAILED',
              message: `Payment verified but supplier confirmation failed: ${failedDetails}. Automatic refund completed.`,
            };
          } else {
            return {
              status: 'FAILED',
              message: `Payment verified but supplier confirmation failed: ${failedDetails}. Automatic refund failed: ${refundRes.message}. Admin review required.`,
            };
          }
        } catch (refundErr: unknown) {
          const refundErrMsg = refundErr instanceof Error ? refundErr.message : 'Unknown refund error';
          return {
            status: 'FAILED',
            message: `Payment verified but supplier confirmation failed: ${failedDetails}. Automatic refund encountered error: ${refundErrMsg}. Admin review required.`,
          };
        }
      }
    }

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.payment.updateMany({
        where: { id: payment.id, status: PaymentStatus.PROCESSING },
        data: {
          status: PaymentStatus.FAILED,
          metadata: { failureReason: result.message } as Prisma.InputJsonValue,
        },
      });
      if (updated.count !== 1) {
        throw new ConflictException('Payment status has changed. Operation aborted.');
      }

      await tx.paymentEvent.create({
        data: {
          paymentId: payment.id,
          eventType: 'FAILED',
          amount: payment.amount,
          currency: payment.currency,
          providerReference: dto.providerReference,
          metadata: { failureReason: result.message } as Prisma.InputJsonValue,
        },
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: 'PAYMENT_FAILED',
          metadata: { paymentId: payment.id, error: result.message } as any,
        },
      });

      const allBookings = [payment.booking, ...(payment.booking?.addons || [])];
      for (const b of allBookings) {
        if (!b) continue;
        await tx.booking.update({
          where: { id: b.id },
          data: { status: BookingStatus.CANCELLED },
        });
        await tx.departure.update({
          where: { id: b.departureId },
          data: { bookedSlots: { decrement: b.numberOfTravelers } },
        });
        await tx.busSeatReservation.deleteMany({
          where: { bookingId: b.id },
        });
      }
    });

    return { status: 'FAILED', message: result.message ?? 'Payment failed' };
  }

  async refund(paymentId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        booking: {
          select: {
            userId: true,
          },
        },
      },
    });

    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== PaymentStatus.PAID) {
      throw new BadRequestException('Only PAID payments can be refunded');
    }

    const provider = this.getProvider(payment.provider);
    const refundRes = await provider.refund({
      providerReference: payment.providerReference!,
      amount: payment.amount,
    });

    if (!refundRes.success) {
      throw new BadRequestException(`Refund failed: ${refundRes.message}`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.REFUNDED,
          metadata: {
            ...(payment.metadata as Record<string, any> || {}),
            refundResponse: refundRes.metadata,
          } as Prisma.InputJsonValue,
        },
      });

      await tx.paymentEvent.create({
        data: {
          paymentId: payment.id,
          eventType: 'REFUNDED',
          amount: payment.amount,
          currency: payment.currency,
          providerReference: payment.providerReference,
          metadata: { refundResponse: refundRes.metadata } as Prisma.InputJsonValue,
        },
      });

      if (payment.booking) {
        await tx.auditLog.create({
          data: {
            userId: payment.booking.userId,
            action: 'PAYMENT_REFUNDED',
            metadata: { paymentId: payment.id, amount: payment.amount } as any,
          },
        });
      }
    });

    return { success: true };
  }
}
