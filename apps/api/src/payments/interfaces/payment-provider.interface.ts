export interface InitiateParams {
  bookingId: string;
  amount: number;
  currency: string;
}

export interface InitiateResult {
  providerReference: string;
  redirectUrl?: string;
  // Form-POST gateways (e.g. eSewa) return field values + submitUrl instead of a redirect
  formData?: Record<string, string>;
  submitUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface VerifyParams {
  providerReference: string;
  amount: number;
  currency?: string;
  bookingId?: string;
  extraData?: string;
}

export interface VerifyResult {
  success: boolean;
  retryable?: boolean;
  message?: string;
  metadata?: Record<string, unknown>;
}

export interface RefundParams {
  providerReference: string;
  amount: number;
}

export interface RefundResult {
  success: boolean;
  message?: string;
  metadata?: Record<string, unknown>;
}

export interface IPaymentProvider {
  initiate(params: InitiateParams): Promise<InitiateResult>;
  verify(params: VerifyParams): Promise<VerifyResult>;
  refund(params: RefundParams): Promise<RefundResult>;
}
