import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import {
  IPaymentProvider,
  InitiateParams,
  InitiateResult,
  VerifyParams,
  VerifyResult,
} from '../interfaces/payment-provider.interface';

// Khalti e-Payment v2 flow:
//   1. Backend POSTs to Khalti initiate API → receives pidx + payment_url.
//   2. Frontend redirects user to payment_url.
//   3. Khalti redirects to return_url?pidx=<pidx>&status=Completed&...
//   4. Frontend passes pidx to /payments/verify as providerReference.
//   5. Backend calls Khalti lookup API server-side — never trusts the redirect status.

@Injectable()
export class KhaltiProvider implements IPaymentProvider {
  private readonly logger = new Logger(KhaltiProvider.name);
  private readonly secretKey: string;
  private readonly apiUrl: string;
  private readonly returnUrl: string;
  private readonly websiteUrl: string;

  constructor(private readonly config: ConfigService) {
    this.secretKey  = config.getOrThrow('KHALTI_SECRET_KEY');
    this.apiUrl     = config.getOrThrow('KHALTI_API_URL');
    this.returnUrl  = config.getOrThrow('KHALTI_RETURN_URL');
    this.websiteUrl = config.getOrThrow('KHALTI_WEBSITE_URL');
  }

  async initiate({ bookingId, amount }: InitiateParams): Promise<InitiateResult> {
    const { data } = await axios.post(
      `${this.apiUrl}/api/v2/epayment/initiate/`,
      {
        return_url: this.returnUrl,
        website_url: this.websiteUrl,
        amount,                          // paisa
        purchase_order_id: bookingId,
        purchase_order_name: 'Yatra Nepal Booking',
      },
      { headers: { Authorization: `Key ${this.secretKey}` } },
    );

    return {
      providerReference: data.pidx,
      redirectUrl: data.payment_url,
    };
  }

  async verify({ providerReference, amount, bookingId }: VerifyParams): Promise<VerifyResult> {
    try {
      const { data } = await axios.post(
        `${this.apiUrl}/api/v2/epayment/lookup/`,
        { pidx: providerReference },
        { headers: { Authorization: `Key ${this.secretKey}` } },
      );

      if (data?.total_amount != null && Number(data.total_amount) !== amount) {
        return { success: false, message: 'Khalti amount does not match the booking', metadata: data };
      }
      if (data?.purchase_order_id && data.purchase_order_id !== bookingId) {
        return { success: false, message: 'Khalti order does not match the booking', metadata: data };
      }
      if (data?.status === 'Completed') {
        return { success: true, metadata: data };
      }
      return {
        success: false,
        retryable: ['Pending', 'Initiated'].includes(data?.status),
        message: `Khalti status: ${data?.status}`,
        metadata: data,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Khalti verification request failed';
      this.logger.error('Khalti verify error', msg);
      return { success: false, retryable: true, message: msg };
    }
  }

  async refund({ providerReference, amount }: { providerReference: string; amount: number }): Promise<{ success: boolean; message?: string }> {
    this.logger.warn(`Automated refund requested for Khalti reference ${providerReference} of amount ${amount} - this must be resolved manually.`);
    return { success: false, message: 'Automated refunds are not supported by the Khalti integration' };
  }
}
