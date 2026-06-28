import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import axios from 'axios';
import {
  IPaymentProvider,
  InitiateParams,
  InitiateResult,
  VerifyParams,
  VerifyResult,
} from '../interfaces/payment-provider.interface';

// eSewa v2 flow:
//   1. Backend builds a signed form and returns formData + submitUrl to frontend.
//   2. Frontend POSTs the form to eSewa's payment page.
//   3. eSewa redirects to success_url?data=<base64_json> on completion.
//   4. Frontend extracts transaction_uuid from the decoded data and calls /payments/verify.
//   5. Backend verifies server-side by calling eSewa's status-check API — never trusts
//      the redirect data alone.

@Injectable()
export class EsewaProvider implements IPaymentProvider {
  private readonly logger = new Logger(EsewaProvider.name);
  private readonly productCode: string;
  private readonly secretKey: string;
  private readonly apiUrl: string;
  private readonly successUrl: string;
  private readonly failureUrl: string;

  constructor(private readonly config: ConfigService) {
    this.productCode = config.getOrThrow('ESEWA_PRODUCT_CODE');
    this.secretKey   = config.getOrThrow('ESEWA_SECRET_KEY');
    this.apiUrl      = config.getOrThrow('ESEWA_API_URL');
    this.successUrl  = config.getOrThrow('ESEWA_SUCCESS_URL');
    this.failureUrl  = config.getOrThrow('ESEWA_FAILURE_URL');
  }

  async initiate({ bookingId, amount }: InitiateParams): Promise<InitiateResult> {
    const transactionUuid = `${bookingId}-${Date.now()}`;
    const totalAmount = (amount / 100).toFixed(2); // eSewa expects amount in Rupees, not paisa

    // eSewa requires these exact field names in the signature message
    const message = `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${this.productCode}`;
    const signature = createHmac('sha256', this.secretKey)
      .update(message)
      .digest('base64');

    const formData: Record<string, string> = {
      amount: totalAmount,
      tax_amount: '0',
      total_amount: totalAmount,
      transaction_uuid: transactionUuid,
      product_code: this.productCode,
      product_service_charge: '0',
      product_delivery_charge: '0',
      success_url: this.successUrl,
      failure_url: this.failureUrl,
      signed_field_names: 'total_amount,transaction_uuid,product_code',
      signature,
    };

    return {
      providerReference: transactionUuid,
      submitUrl: `${this.apiUrl}/api/epay/main/v2/form`,
      formData,
    };
  }

  async verify({ providerReference, amount, extraData }: VerifyParams): Promise<VerifyResult> {
    try {
      const expectedAmountRs = amount / 100;

      // 1. Verify signed response payload if provided by client
      if (extraData) {
        let decoded: any;
        try {
          decoded = JSON.parse(Buffer.from(extraData, 'base64').toString('utf-8'));
        } catch {
          return { success: false, message: 'Invalid base64 data payload' };
        }

        const signature = decoded.signature;
        const signedFieldNames = decoded.signed_field_names || '';
        const fieldNames = signedFieldNames.split(',');
        const message = fieldNames.map((field: string) => `${field}=${decoded[field] || ''}`).join(',');

        const computedSignature = createHmac('sha256', this.secretKey)
          .update(message)
          .digest('base64');

        if (computedSignature !== signature) {
          return { success: false, message: 'eSewa response signature is invalid' };
        }

        if (decoded.transaction_uuid !== providerReference) {
          return { success: false, message: 'eSewa transaction UUID mismatch' };
        }

        const decodedAmount = Number(decoded.total_amount);
        if (isNaN(decodedAmount) || Math.abs(decodedAmount - expectedAmountRs) > 0.01) {
          return { success: false, message: 'eSewa amount mismatch' };
        }

        if (decoded.status !== 'COMPLETE') {
          return { success: false, message: `eSewa transaction status: ${decoded.status}` };
        }
      }

      // 2. Server-to-server status check validation
      const { data } = await axios.get(
        `${this.apiUrl}/api/epay/transaction/statuscheck`,
        {
          params: {
            product_code: this.productCode,
            total_amount: expectedAmountRs.toFixed(2),
            transaction_uuid: providerReference,
          },
        },
      );

      if (data?.total_amount != null && Math.abs(Number(data.total_amount) - expectedAmountRs) > 0.01) {
        return { success: false, message: 'eSewa amount does not match the booking', metadata: data };
      }
      if (data?.status === 'COMPLETE') {
        return { success: true, metadata: data };
      }
      return {
        success: false,
        retryable: data?.status === 'PENDING',
        message: `eSewa status: ${data?.status}`,
        metadata: data,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'eSewa verification request failed';
      this.logger.error('eSewa verify error', msg);
      return { success: false, retryable: true, message: msg };
    }
  }

  async refund({ providerReference, amount }: { providerReference: string; amount: number }): Promise<{ success: boolean; message?: string }> {
    this.logger.warn(`Automated refund requested for eSewa reference ${providerReference} of amount ${amount} - this must be resolved manually.`);
    return { success: false, message: 'Automated refunds are not supported by the eSewa integration' };
  }
}
