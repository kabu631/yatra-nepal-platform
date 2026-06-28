import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe = require('stripe');
import {
  IPaymentProvider,
  InitiateParams,
  InitiateResult,
  VerifyParams,
  VerifyResult,
} from '../interfaces/payment-provider.interface';

// Stripe flow (international cards):
//   1. Backend creates a PaymentIntent → returns clientSecret to frontend.
//   2. Frontend uses Stripe.js / Elements to collect card details and confirms payment
//      using the clientSecret — card data never touches our server.
//   3. Stripe webhook (production) or manual /payments/verify (sandbox/dev) confirms.
//   4. Backend retrieves the PaymentIntent server-side to check status — never trusts
//      the frontend's confirmation alone.

@Injectable()
export class StripeProvider implements IPaymentProvider {
  private readonly logger = new Logger(StripeProvider.name);
  private readonly stripe: Stripe;

  constructor(private readonly config: ConfigService) {
    this.stripe = new Stripe(config.getOrThrow('STRIPE_SECRET_KEY'), {
      apiVersion: '2026-05-27.dahlia',
    });
  }

  async initiate({ bookingId, amount, currency }: InitiateParams): Promise<InitiateResult> {
    // Stripe amounts are in the smallest unit (paisa/cents)
    const paymentIntent = await this.stripe.paymentIntents.create({
      amount,
      currency: currency.toLowerCase(),  // 'npr' or 'usd'
      metadata: { bookingId },
      description: `Yatra Nepal booking ${bookingId}`,
    });

    return {
      providerReference: paymentIntent.id,
      // clientSecret is passed to the frontend for Stripe.js to confirm the payment.
      // It is NOT a secret — safe to expose to the browser.
      metadata: { clientSecret: paymentIntent.client_secret },
    };
  }

  async verify({ providerReference, amount, currency, bookingId }: VerifyParams): Promise<VerifyResult> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(providerReference);

      const matchesPayment = (paymentIntent.amount == null || paymentIntent.amount === amount)
        && (!currency || !paymentIntent.currency || paymentIntent.currency.toUpperCase() === currency.toUpperCase())
        && (!bookingId || paymentIntent.metadata?.bookingId === bookingId);
      if (!matchesPayment) {
        return { success: false, message: 'Stripe payment details do not match the booking' };
      }

      if (paymentIntent.status === 'succeeded') {
        return { success: true, metadata: { status: paymentIntent.status } };
      }
      return {
        success: false,
        retryable: ['processing', 'requires_action', 'requires_confirmation'].includes(paymentIntent.status),
        message: `Stripe PaymentIntent status: ${paymentIntent.status}`,
        metadata: { status: paymentIntent.status },
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Stripe verification failed';
      this.logger.error('Stripe verify error', msg);
      return { success: false, retryable: true, message: msg };
    }
  }

  async refund({ providerReference, amount }: { providerReference: string; amount: number }): Promise<{ success: boolean; message?: string; metadata?: Record<string, unknown> }> {
    try {
      const refund = await this.stripe.refunds.create({
        payment_intent: providerReference,
        amount,
      });
      return { success: true, metadata: { refundId: refund.id, status: refund.status } };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Stripe refund failed';
      this.logger.error('Stripe refund error', msg);
      return { success: false, message: msg };
    }
  }
}
