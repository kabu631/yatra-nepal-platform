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

// Stripe flow (international cards) — hosted Checkout, so card details never touch our site:
//   1. Backend creates a Checkout Session for the exact server-computed amount and
//      returns its URL; the browser is redirected there.
//   2. Stripe sends the traveller back to STRIPE_SUCCESS_URL?session_id=cs_…
//   3. The web app calls /payments/verify; the backend retrieves the session from
//      Stripe and checks amount, currency, booking and payment status — the redirect
//      itself is never trusted.

/** Stripe's minimum session lifetime; abandoned sessions can also be expired early. */
const SESSION_LIFETIME_S = 30 * 60;

@Injectable()
export class StripeProvider implements IPaymentProvider {
  private readonly logger = new Logger(StripeProvider.name);
  private readonly stripe: Stripe;
  private readonly successUrl: string;
  private readonly cancelUrl: string;

  constructor(private readonly config: ConfigService) {
    this.stripe = new Stripe(config.getOrThrow('STRIPE_SECRET_KEY'), {
      apiVersion: '2026-05-27.dahlia',
    });
    const web = (config.get<string>('WEB_ORIGIN') ?? 'http://localhost:3000').split(',')[0].trim();
    this.successUrl = config.get<string>('STRIPE_SUCCESS_URL') ?? `${web}/payments/result?provider=stripe`;
    this.cancelUrl = config.get<string>('STRIPE_CANCEL_URL') ?? `${web}/bookings`;
  }

  async initiate({ bookingId, amount, currency }: InitiateParams): Promise<InitiateResult> {
    const separator = this.successUrl.includes('?') ? '&' : '?';
    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: currency.toLowerCase(), // amounts are already in the smallest unit
            unit_amount: amount,
            product_data: { name: `Yatra Nepal booking ${bookingId.slice(-8).toUpperCase()}` },
          },
        },
      ],
      metadata: { bookingId },
      payment_intent_data: { metadata: { bookingId } },
      success_url: `${this.successUrl}${separator}session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: this.cancelUrl,
      expires_at: Math.floor(Date.now() / 1000) + SESSION_LIFETIME_S,
    });

    if (!session.url) throw new Error('Stripe did not return a checkout URL');
    return {
      providerReference: session.id,
      redirectUrl: session.url,
      metadata: { sessionId: session.id },
    };
  }

  async verify({ providerReference, amount, currency, bookingId }: VerifyParams): Promise<VerifyResult> {
    try {
      const session = await this.stripe.checkout.sessions.retrieve(providerReference);

      const matchesPayment = session.amount_total === amount
        && (!currency || session.currency?.toUpperCase() === currency.toUpperCase())
        && (!bookingId || session.metadata?.bookingId === bookingId);
      if (!matchesPayment) {
        return { success: false, message: 'Stripe payment details do not match the booking' };
      }

      const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
      if (session.payment_status === 'paid') {
        return { success: true, metadata: { status: session.status, paymentIntent } };
      }
      return {
        success: false,
        // Still open (e.g. bank authentication in progress) — the traveller may retry verification.
        retryable: session.status === 'open',
        message: `Stripe checkout is ${session.status} (payment ${session.payment_status})`,
        metadata: { status: session.status, paymentStatus: session.payment_status },
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Stripe verification failed';
      this.logger.error('Stripe verify error', msg);
      return { success: false, retryable: true, message: msg };
    }
  }

  /** Expire an unfinished session so it can't be paid after the traveller starts over. */
  async cancel(providerReference: string): Promise<boolean> {
    try {
      const session = await this.stripe.checkout.sessions.retrieve(providerReference);
      if (session.status === 'expired') return true;
      if (session.status !== 'open' || session.payment_status === 'paid') return false;
      await this.stripe.checkout.sessions.expire(providerReference);
      return true;
    } catch (err: unknown) {
      this.logger.warn(`Could not expire Stripe session ${providerReference}: ${(err as Error).message}`);
      return false;
    }
  }

  async refund({ providerReference, amount }: { providerReference: string; amount: number }): Promise<{ success: boolean; message?: string; metadata?: Record<string, unknown> }> {
    try {
      // Payments made through Checkout are referenced by session; refunds need its PaymentIntent.
      let paymentIntent = providerReference;
      if (providerReference.startsWith('cs_')) {
        const session = await this.stripe.checkout.sessions.retrieve(providerReference);
        const id = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
        if (!id) return { success: false, message: 'This Stripe session has no payment to refund' };
        paymentIntent = id;
      }
      const refund = await this.stripe.refunds.create({ payment_intent: paymentIntent, amount });
      return { success: true, metadata: { refundId: refund.id, status: refund.status } };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Stripe refund failed';
      this.logger.error('Stripe refund error', msg);
      return { success: false, message: msg };
    }
  }
}
