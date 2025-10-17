// dto/paystack.dto.ts

export interface PaystackInitializeDto {
  email: string;
  amount: number; // Amount in kobo (smallest currency unit)
  currency?: string;
  reference?: string;
  callback_url?: string;
  plan?: string;
  invoice_limit?: number;
  metadata?: {
    [key: string]: any;
  };
  channels?: string[];
  split_code?: string;
  subaccount?: string;
  transaction_charge?: number;
  bearer?: string;
}

export interface PaystackVerifyDto {
  reference: string;
}

export interface PaystackTransferDto {
  source: string;
  amount: number; // Amount in kobo
  recipient: string;
  reason?: string;
  currency?: string;
  reference?: string;
  metadata?: {
    [key: string]: any;
  };
}

export interface PaystackSubaccountDto {
  business_name: string;
  settlement_bank: string;
  account_number: string;
  percentage_charge: number;
  description?: string;
  primary_contact_email?: string;
  primary_contact_name?: string;
  primary_contact_phone?: string;
  metadata?: {
    [key: string]: any;
  };
}

export interface PaystackWebhookDto {
  event: string;
  data: {
    id: number;
    domain: string;
    status: string;
    reference: string;
    amount: number;
    message: string;
    gateway_response: string;
    paid_at: string;
    created_at: string;
    channel: string;
    currency: string;
    ip_address: string;
    metadata: {
      [key: string]: any;
    };
    customer: {
      id: number;
      first_name: string;
      last_name: string;
      email: string;
      phone: string;
      metadata: any;
      customer_code: string;
    };
    authorization: {
      authorization_code: string;
      bin: string;
      last4: string;
      exp_month: string;
      exp_year: string;
      channel: string;
      card_type: string;
      bank: string;
      country_code: string;
      brand: string;
      reusable: boolean;
      signature: string;
      account_name: string;
    };
  };
}

export interface PaystackMobileMoneyDto {
  email: string;
  amount: number;
  currency: string;
  phone: string;
  provider: string; // mtn, airtel, tigo, vodafone
  metadata?: {
    [key: string]: any;
  };
  callback_url?: string;
}

export interface PaystackBankDto {
  account_number: string;
  bank_code: string;
  account_name?: string;
}

export interface PaystackRecipientDto {
  type: "nuban" | "mobile_money" | "basa";
  name: string;
  account_number: string;
  bank_code: string;
  currency?: string;
  description?: string;
  metadata?: {
    [key: string]: any;
  };
}