import { Injectable } from '@nestjs/common';
import {
  IPaymentProvider,
  InitiateParams,
  InitiateResult,
  VerifyParams,
  VerifyResult,
} from '../interfaces/payment-provider.interface';

// Reference prefix determines outcome in tests and local development:
//   "FAIL_..." → simulated failure
//   anything else → simulated success
@Injectable()
export class FakeProvider implements IPaymentProvider {
  async initiate({ bookingId }: InitiateParams): Promise<InitiateResult> {
    return {
      providerReference: `FAKE_${bookingId}_${Date.now()}`,
    };
  }

  async verify({ providerReference }: VerifyParams): Promise<VerifyResult> {
    if (providerReference.startsWith('FAIL')) {
      return { success: false, message: 'Simulated payment failure' };
    }
    return { success: true, message: 'Simulated payment success' };
  }

  async cancel(): Promise<boolean> {
    return true;
  }

  async refund({ providerReference, amount }: { providerReference: string; amount: number }): Promise<{ success: boolean; message?: string }> {
    if (providerReference.startsWith('REFUND_FAIL')) {
      return { success: false, message: 'Simulated refund failure' };
    }
    return { success: true, message: `Simulated refund of ${amount} for ${providerReference} successful` };
  }
}
