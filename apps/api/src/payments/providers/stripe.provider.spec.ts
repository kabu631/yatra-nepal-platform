import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { StripeProvider } from './stripe.provider';

// Mock the entire Stripe SDK before importing the provider
const mockCreate = jest.fn();
const mockRetrieve = jest.fn();
const mockExpire = jest.fn();
const mockRefund = jest.fn();

// Stripe uses `export =` (CJS), so require('stripe') returns the constructor itself.
jest.mock('stripe', () => {
  const ctor = jest.fn().mockImplementation(() => ({
    checkout: { sessions: { create: mockCreate, retrieve: mockRetrieve, expire: mockExpire } },
    refunds: { create: mockRefund },
  }));
  return ctor;
});

const paidSession = {
  id: 'cs_test_1',
  status: 'complete',
  payment_status: 'paid',
  amount_total: 45_000,
  currency: 'usd',
  metadata: { bookingId: 'bk-1' },
  payment_intent: 'pi_1',
};

describe('StripeProvider', () => {
  let provider: StripeProvider;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        StripeProvider,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: () => 'sk_test_fake_key_for_unit_tests',
            get: (key: string) => (key === 'WEB_ORIGIN' ? 'https://yatra.example,https://www.yatra.example' : undefined),
          },
        },
      ],
    }).compile();
    provider = module.get(StripeProvider);
  });

  describe('initiate', () => {
    it('creates a hosted Checkout Session for the exact amount and returns its URL', async () => {
      mockCreate.mockResolvedValue({ id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/cs_test_1' });

      const result = await provider.initiate({ bookingId: 'bk-1', amount: 45_000, currency: 'USD' });

      expect(result).toMatchObject({ providerReference: 'cs_test_1', redirectUrl: 'https://checkout.stripe.com/c/pay/cs_test_1' });
      const args = mockCreate.mock.calls[0][0];
      expect(args.line_items[0].price_data).toMatchObject({ currency: 'usd', unit_amount: 45_000 });
      expect(args.metadata).toEqual({ bookingId: 'bk-1' });
      expect(args.success_url).toBe('https://yatra.example/payments/result?provider=stripe&session_id={CHECKOUT_SESSION_ID}');
    });
  });

  describe('verify', () => {
    it('succeeds only when the session is paid and matches the booking', async () => {
      mockRetrieve.mockResolvedValue(paidSession);
      const result = await provider.verify({ providerReference: 'cs_test_1', amount: 45_000, currency: 'USD', bookingId: 'bk-1' });
      expect(result.success).toBe(true);
    });

    it('rejects a paid session for a different amount', async () => {
      mockRetrieve.mockResolvedValue({ ...paidSession, amount_total: 100 });
      const result = await provider.verify({ providerReference: 'cs_test_1', amount: 45_000, currency: 'USD', bookingId: 'bk-1' });
      expect(result).toMatchObject({ success: false });
    });

    it('rejects a session that belongs to another booking', async () => {
      mockRetrieve.mockResolvedValue({ ...paidSession, metadata: { bookingId: 'someone-else' } });
      const result = await provider.verify({ providerReference: 'cs_test_1', amount: 45_000, currency: 'USD', bookingId: 'bk-1' });
      expect(result.success).toBe(false);
    });

    it('reports an open, unpaid session as retryable', async () => {
      mockRetrieve.mockResolvedValue({ ...paidSession, status: 'open', payment_status: 'unpaid' });
      const result = await provider.verify({ providerReference: 'cs_test_1', amount: 45_000, currency: 'USD', bookingId: 'bk-1' });
      expect(result).toMatchObject({ success: false, retryable: true });
    });

    it('returns failure on Stripe SDK error', async () => {
      mockRetrieve.mockRejectedValue(new Error('network'));
      const result = await provider.verify({ providerReference: 'cs_test_1', amount: 45_000 });
      expect(result).toMatchObject({ success: false, retryable: true });
    });
  });

  describe('cancel', () => {
    it('expires an open session so it can no longer be paid', async () => {
      mockRetrieve.mockResolvedValue({ ...paidSession, status: 'open', payment_status: 'unpaid' });
      await expect(provider.cancel('cs_test_1')).resolves.toBe(true);
      expect(mockExpire).toHaveBeenCalledWith('cs_test_1');
    });

    it('refuses to cancel a session that was already paid', async () => {
      mockRetrieve.mockResolvedValue(paidSession);
      await expect(provider.cancel('cs_test_1')).resolves.toBe(false);
      expect(mockExpire).not.toHaveBeenCalled();
    });
  });

  describe('refund', () => {
    it('refunds the PaymentIntent behind a Checkout Session', async () => {
      mockRetrieve.mockResolvedValue(paidSession);
      mockRefund.mockResolvedValue({ id: 're_1', status: 'succeeded' });
      const result = await provider.refund({ providerReference: 'cs_test_1', amount: 45_000 });
      expect(mockRefund).toHaveBeenCalledWith({ payment_intent: 'pi_1', amount: 45_000 });
      expect(result.success).toBe(true);
    });
  });
});
