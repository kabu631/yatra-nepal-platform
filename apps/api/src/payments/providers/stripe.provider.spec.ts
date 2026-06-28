import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { StripeProvider } from './stripe.provider';

// Mock the entire Stripe SDK before importing the provider
const mockCreate   = jest.fn();
const mockRetrieve = jest.fn();

// Stripe uses `export =` (CJS), so require('stripe') returns the constructor itself.
jest.mock('stripe', () => {
  const ctor = jest.fn().mockImplementation(() => ({
    paymentIntents: { create: mockCreate, retrieve: mockRetrieve },
  }));
  return ctor;
});

describe('StripeProvider', () => {
  let provider: StripeProvider;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        StripeProvider,
        {
          provide: ConfigService,
          useValue: { getOrThrow: () => 'sk_test_fake_key_for_unit_tests' },
        },
      ],
    }).compile();
    provider = module.get(StripeProvider);
  });

  describe('initiate', () => {
    it('creates a PaymentIntent and returns its id as providerReference', async () => {
      mockCreate.mockResolvedValue({ id: 'pi_test_123', client_secret: 'pi_test_123_secret' });

      const result = await provider.initiate({ bookingId: 'bk-1', amount: 5000, currency: 'USD' });

      expect(result.providerReference).toBe('pi_test_123');
      expect(result.metadata?.clientSecret).toBe('pi_test_123_secret');
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 5000, currency: 'usd', metadata: { bookingId: 'bk-1' } }),
      );
    });
  });

  describe('verify', () => {
    it('returns success when PaymentIntent status is succeeded', async () => {
      mockRetrieve.mockResolvedValue({ id: 'pi_test_123', status: 'succeeded' });

      const result = await provider.verify({ providerReference: 'pi_test_123', amount: 5000 });
      expect(result.success).toBe(true);
    });

    it('returns failure when PaymentIntent status is requires_payment_method', async () => {
      mockRetrieve.mockResolvedValue({ id: 'pi_test_123', status: 'requires_payment_method' });

      const result = await provider.verify({ providerReference: 'pi_test_123', amount: 5000 });
      expect(result.success).toBe(false);
      expect(result.message).toContain('requires_payment_method');
    });

    it('returns failure on Stripe SDK error', async () => {
      mockRetrieve.mockRejectedValue(new Error('No such payment_intent'));

      const result = await provider.verify({ providerReference: 'pi_bad', amount: 5000 });
      expect(result.success).toBe(false);
      expect(result.message).toContain('No such payment_intent');
    });
  });
});
