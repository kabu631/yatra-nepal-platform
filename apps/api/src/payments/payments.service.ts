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
  ) {}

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

    // Guard against double-payment on the same booking
    const existing = await this.prisma.payment.findFirst({
      where: {
        bookingId: dto.bookingId,
        status: { in: [PaymentStatus.PENDING, PaymentStatus.PROCESSING, PaymentStatus.PAID] },
      },
    });
    if (existing) throw new ConflictException('A payment is already in progress for this booking');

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
            idempotencyKey: `pay_init_${booking.id}_${dto.provider}`, // safe lock per booking+provider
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
