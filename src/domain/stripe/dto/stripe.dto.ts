export class StripeDto {
  userId: number;
  email: string; // Freelancer/Company email
  fullName: string; // Freelancer/Company full name
  country?: string = "US";
}

export class PaymentIntentDto {
  amount: number;
  serviceCharge?: number;
  currency: string;
  paymentMethodTypes?: string[];
  metadata: any;
  successUrl?: string;
  cancelUrl?: string;
  email?: string;
}

export class LinkBankAccountDto {
  accountNumber: string;
  routingNumber: string;
  accountHolderName: string;
  accountType: string;
  country: string;
}
