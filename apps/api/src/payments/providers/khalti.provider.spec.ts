import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { KhaltiProvider } from './khalti.provider';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const CONFIG = {
  KHALTI_SECRET_KEY: 'test_secret_key',
  KHALTI_API_URL: 'https://a.khalti.com',
  KHALTI_RETURN_URL: 'http://localhost:3000/payments/success',
  KHALTI_WEBSITE_URL: 'http://localhost:3000',
};

describe('KhaltiProvider', () => {
  let provider: KhaltiProvider;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        KhaltiProvider,
        {
          provide: ConfigService,
          useValue: { getOrThrow: (key: string) => CONFIG[key as keyof typeof CONFIG] },
        },
      ],
    }).compile();
    provider = module.get(KhaltiProvider);
  });

  afterEach(() => jest.clearAllMocks());

  describe('initiate', () => {
    it('calls Khalti initiate API and returns pidx as providerReference', async () => {
      mockedAxios.post = jest.fn().mockResolvedValueOnce({
        data: { pidx: 'test-pidx-123', payment_url: 'https://a.khalti.com/pay/test-pidx-123' },
      });

      const result = await provider.initiate({ bookingId: 'bk-1', amount: 5000, currency: 'NPR' });

      expect(result.providerReference).toBe('test-pidx-123');
      expect(result.redirectUrl).toContain('test-pidx-123');
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('initiate'),
        expect.objectContaining({ purchase_order_id: 'bk-1', amount: 5000 }),
        expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Key test_secret_key' }) }),
      );
    });
  });

  describe('verify', () => {
    it('returns success when Khalti status is Completed', async () => {
      mockedAxios.post = jest.fn().mockResolvedValueOnce({ data: { status: 'Completed', pidx: 'pidx-1' } });

      const result = await provider.verify({ providerReference: 'pidx-1', amount: 5000 });

      expect(result.success).toBe(true);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('lookup'),
        { pidx: 'pidx-1' },
        expect.any(Object),
      );
    });

    it('returns failure when Khalti status is Pending', async () => {
      mockedAxios.post = jest.fn().mockResolvedValueOnce({ data: { status: 'Pending' } });

      const result = await provider.verify({ providerReference: 'pidx-1', amount: 5000 });
      expect(result.success).toBe(false);
    });

    it('returns failure on network error', async () => {
      mockedAxios.post = jest.fn().mockRejectedValueOnce(new Error('timeout'));

      const result = await provider.verify({ providerReference: 'pidx-1', amount: 5000 });
      expect(result.success).toBe(false);
      expect(result.message).toContain('timeout');
    });
  });
});
