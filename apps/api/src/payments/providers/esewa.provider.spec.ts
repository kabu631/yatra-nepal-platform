import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { EsewaProvider } from './esewa.provider';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const CONFIG = {
  ESEWA_PRODUCT_CODE: 'EPAYTEST',
  ESEWA_SECRET_KEY: '8gBm/:&EnhH.1/q',
  ESEWA_API_URL: 'https://rc-epay.esewa.com.np',
  ESEWA_SUCCESS_URL: 'http://localhost:3000/payments/success',
  ESEWA_FAILURE_URL: 'http://localhost:3000/payments/failure',
};

describe('EsewaProvider', () => {
  let provider: EsewaProvider;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        EsewaProvider,
        {
          provide: ConfigService,
          useValue: { getOrThrow: (key: string) => CONFIG[key as keyof typeof CONFIG] },
        },
      ],
    }).compile();
    provider = module.get(EsewaProvider);
  });

  afterEach(() => jest.clearAllMocks());

  describe('initiate', () => {
    it('returns formData with a valid HMAC signature and correct submitUrl', async () => {
      const result = await provider.initiate({ bookingId: 'bk-1', amount: 17_000_000, currency: 'NPR' });

      expect(result.submitUrl).toContain('rc-epay.esewa.com.np');
      expect(result.formData).toBeDefined();
      expect(result.formData!.product_code).toBe('EPAYTEST');
      expect(result.formData!.signature).toBeTruthy();
      expect(result.formData!.total_amount).toBe('170000.00');
      // signed_field_names must list exactly the fields in the HMAC message
      expect(result.formData!.signed_field_names).toBe('total_amount,transaction_uuid,product_code');
    });

    it('includes the bookingId in the transaction_uuid', async () => {
      const result = await provider.initiate({ bookingId: 'my-booking', amount: 1000, currency: 'NPR' });
      expect(result.providerReference).toContain('my-booking');
      expect(result.formData!.transaction_uuid).toContain('my-booking');
    });
  });

  describe('verify', () => {
    it('returns success when eSewa status is COMPLETE', async () => {
      mockedAxios.get = jest.fn().mockResolvedValue({ data: { status: 'COMPLETE', transaction_uuid: 'ref-1' } });

      const result = await provider.verify({ providerReference: 'ref-1', amount: 17_000_000 });

      expect(result.success).toBe(true);
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining('statuscheck'),
        expect.objectContaining({ params: expect.objectContaining({ transaction_uuid: 'ref-1' }) }),
      );
    });

    it('returns failure when eSewa status is PENDING', async () => {
      mockedAxios.get = jest.fn().mockResolvedValue({ data: { status: 'PENDING' } });

      const result = await provider.verify({ providerReference: 'ref-1', amount: 100 });
      expect(result.success).toBe(false);
    });

    it('returns failure when the HTTP call throws', async () => {
      mockedAxios.get = jest.fn().mockRejectedValue(new Error('network error'));

      const result = await provider.verify({ providerReference: 'ref-1', amount: 100 });
      expect(result.success).toBe(false);
      expect(result.message).toContain('network error');
    });
  });
});
