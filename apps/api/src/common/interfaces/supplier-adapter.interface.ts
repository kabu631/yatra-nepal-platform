export interface RecheckResult {
  available: boolean;
  priceAmount: number; // in smallest unit (paisa)
  priceCurrency: string;
}

export interface HoldResult {
  holdRef: string;
  expiry: Date; // UTC expiry of the hold
}

export interface SupplierAdapter<TCriteria, TOption, TSelection, TConfirmation> {
  search(criteria: TCriteria): Promise<TOption[]>;
  recheck(optionRef: string): Promise<RecheckResult>;
  hold(selection: TSelection): Promise<HoldResult>;
  confirm(holdRef: string, paymentRef: string): Promise<TConfirmation>;
  cancel(bookingRef: string): Promise<{ success: boolean; refundAmount?: number }>;
}
