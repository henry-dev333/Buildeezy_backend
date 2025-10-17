export interface PawapayDepositDto {
  depositId: string;
  amount: string;
  currency: string;
  correspondent: string;
  payer: {
    address: {
      value: string;
    };
    type: string;
  };
  customerTimestamp: string;
  statementDescription: string;
  country: string;
  preAuthorisationCode: string;
  metadata: Array<{
    fieldName: string;
    fieldValue: string;
    isPII: boolean;
  }>;
  returnUrl?: string;
}

export interface PawapayPaymentPageDto {
  depositId: string;
  returnUrl: string;
  statementDescription: string;
  amount: string;
  msisdn: string;
  language: string;
  country: string;
  reason: string;
  metadata: any;
}

export interface PawapayPayoutDto {
  payoutId: string;
  amount: string;
  currency: string;
  country: string;
  correspondent: string;
  recipient: {
    type: string;
    address: {
      value: string;
    };
  };
  customerTimestamp: string;
  statementDescription: string;
  metadata: Array<{
    fieldName: string;
    fieldValue: string;
    isPII: boolean;
  }>;
}

export interface PawapayRefundDto {
  refundId: string;
  depositId: string;
  amount: string;
  metadata: Array<{
    fieldName: string;
    fieldValue: string;
    isPII: boolean;
  }>;
}
