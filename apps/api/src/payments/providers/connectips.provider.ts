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

// ConnectIPS flow:
//   1. Backend builds a signed payment form (HMAC-SHA256 on transaction details).
//   2. Frontend POSTs the form to ConnectIPS.
//   3. ConnectIPS redirects back to success/failure URL.
//   4. Backend verifies by calling ConnectIPS transaction-validation API.

@Injectable()
export class ConnectIpsProvider implements IPaymentProvider {
  private readonly logger = new Logger(ConnectIpsProvider.name);
  private readonly appId: string;
  private readonly appName: string;
  private readonly secretKey: string;
  private readonly apiUrl: string;
  private readonly successUrl: string;
  private readonly failureUrl: string;

  constructor(private readonly config: ConfigService) {
    this.appId      = config.getOrThrow('CONNECTIPS_APP_ID');
    this.appName    = config.getOrThrow('CONNECTIPS_APP_NAME');
    this.secretKey  = config.getOrThrow('CONNECTIPS_SECRET_KEY');
    this.apiUrl     = config.getOrThrow('CONNECTIPS_API_URL');
    this.successUrl = config.getOrThrow('CONNECTIPS_SUCCESS_URL');
    this.failureUrl = config.getOrThrow('CONNECTIPS_FAILURE_URL');
  }

  async initiate({ bookingId, amount }: InitiateParams): Promise<InitiateResult> {
    const txnId = `YATRA-${bookingId}-${Date.now()}`.slice(0, 20);
    // ConnectIPS signs: APPID,APPNAME,TXNID,TXNDATE,TXNCRNCY,TXNAMT,REFERENCEID,REMARKS,PARTICULARS,TOKEN
    const txnDate = new Date().toLocaleDateString('en-GB').split('/').join('-'); // DD-MM-YYYY
    const amountFormatted = (amount / 100).toFixed(2); // ConnectIPS uses rupees with 2dp
    const token = 'TOKEN';
    const message = [
      `APPID=${this.appId}`,
      `APPNAME=${this.appName}`,
      `TXNID=${txnId}`,
      `TXNDATE=${txnDate}`,
      `TXNCRNCY=NPR`,
      `TXNAMT=${amountFormatted}`,
      `REFERENCEID=${bookingId}`,
      `REMARKS=Yatra Nepal booking`,
      `PARTICULARS=Travel booking`,
      `TOKEN=${token}`,
    ].join(',');

    const signature = createHmac('sha256', this.secretKey)
      .update(message)
      .digest('base64');

    return {
      providerReference: txnId,
      submitUrl: `${this.apiUrl}/connectipswebws/api/creditcard/generatetoken`,
      formData: {
        APPID: this.appId,
        APPNAME: this.appName,
        TXNID: txnId,
        TXNDATE: txnDate,
        TXNCRNCY: 'NPR',
        TXNAMT: amountFormatted,
        REFERENCEID: bookingId,
        REMARKS: 'Yatra Nepal booking',
        PARTICULARS: 'Travel booking',
        TOKEN: token,
        TXNTOKEN: signature,
        SUCCESSURL: this.successUrl,
        FAILUREURL: this.failureUrl,
      },
    };
  }

  async verify({ providerReference }: VerifyParams): Promise<VerifyResult> {
    try {
      const { data } = await axios.post(
        `${this.apiUrl}/connectipswebws/api/creditcard/validatetransaction`,
        { appId: this.appId, txnId: providerReference, referenceId: providerReference },
        { headers: { 'Content-Type': 'application/json' } },
      );

      if (data?.status === 'SUCCESS') {
        return { success: true, metadata: data };
      }
      return {
        success: false,
        retryable: ['PENDING', 'INITIATED'].includes(data?.status),
        message: `ConnectIPS status: ${data?.status}`,
        metadata: data,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'ConnectIPS verification failed';
      this.logger.error('ConnectIPS verify error', msg);
      return { success: false, retryable: true, message: msg };
    }
  }

  async refund({ providerReference, amount }: { providerReference: string; amount: number }): Promise<{ success: boolean; message?: string }> {
    this.logger.warn(`Automated refund requested for ConnectIPS reference ${providerReference} of amount ${amount} - this must be resolved manually.`);
    return { success: false, message: 'Automated refunds are not supported by the ConnectIPS integration' };
  }
}
