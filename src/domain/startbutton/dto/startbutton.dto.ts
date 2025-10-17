// dto/startbutton.dto.ts - FIXED VERSION

// ✅ Initialize DTO - ALREADY CORRECT
export interface StartButtonInitializeDto {
  amount: number;          
  currency: string;        
  email: string;          
  reference?: string;      
  metadata?: any;         
  redirectUrl?: string;    
  webhookUrl?: string;     
  paymentMethods?: string[]; 
}

// ✅ Payment Response - ALREADY CORRECT
export interface StartButtonPaymentResponse {
  success: boolean;
  message: string;
  data: string;        // Payment URL from StartButton
  error?: string;      
}

// ✅ FIXED - Updated Verify Response to match actual API structure
export interface StartButtonVerifyResponse {
  success: boolean;
  message?: string;
  data?: {
    transaction: {
      _id: string;
      transType: string;
      status: "initiated" | "pending" | "verified" | "successful" | "abandoned" | "failed";
      merchantId: string;
      transactionReference: string;
      customerEmail: string;
      paymentPartnerId: string;
      userTransactionReference: string;
      isRecurrent: boolean;
      postProcess: any | null;
      createdAt: string;
      updatedAt: string;
      paymentCode: string;
      feeAmount: number;
      narration: string;
      amount: number;
      currency: string;
      initialAmount: number;
      metadata: any;
    };
    authorizationCode: any;
  };
  error?: string;
}

// ✅ FIXED - Updated Webhook DTO with correct event names
export interface StartButtonWebhookDto {
  event: "transaction.successful" | "transaction.failed" | "transaction.pending" | "transaction.initiated";
  data: {
    reference: string;
    amount: number;      // In cents
    currency: string;
    status: "initiated" | "pending" | "ongoing" | "verified" | "successful" | "abandoned";
    metadata?: any;
    createdAt: string;
    updatedAt?: string;
  };
  // Additional webhook verification fields
  signature?: string;
  timestamp?: string;
}

// ✅ Transaction Status Query DTO
export interface StartButtonStatusDto {
  reference: string;
}

// ✅ ALREADY CORRECT - Currency Support Interface
export interface StartButtonSupportedCurrency {
  code: string;
  name: string;
  symbol: string;
  supported: boolean;
  providers: string[];
}

// ✅ ALREADY CORRECT - Currency Support Map
export const STARTBUTTON_SUPPORTED_CURRENCIES: Record<string, StartButtonSupportedCurrency> = {
  // Primary African Markets
  GHS: {
    code: "GHS",
    name: "Ghana Cedi",
    symbol: "₵",
    supported: true,
    providers: ["card", "mobile_money"]
  },
  KES: {
    code: "KES",
    name: "Kenyan Shilling", 
    symbol: "KSh",
    supported: true,
    providers: ["card", "mobile_money"]
  },
  UGX: {
    code: "UGX",
    name: "Ugandan Shilling",
    symbol: "USh", 
    supported: true,
    providers: ["card", "mobile_money"]
  },
  TZS: {
    code: "TZS",
    name: "Tanzanian Shilling",
    symbol: "TSh",
    supported: true,
    providers: ["card", "mobile_money"]
  },
  NGN: {
    code: "NGN",
    name: "Nigerian Naira",
    symbol: "₦",
    supported: true,
    providers: ["bank", "card", "bank_transfer", "ussd", "payattitude"]
  },
  ZAR: {
    code: "ZAR",
    name: "South African Rand",
    symbol: "R",
    supported: true,
    providers: ["eft", "qr", "card"]
  },
  RWF: {
    code: "RWF",
    name: "Rwandan Franc",
    symbol: "RF",
    supported: true,
    providers: ["mobile_money"]
  },
  ZMW: {
    code: "ZMW",
    name: "Zambian Kwacha",
    symbol: "ZK",
    supported: true,
    providers: ["card", "mobile_money"]
  },
  MWK: {
    code: "MWK",
    name: "Malawian Kwacha",
    symbol: "MK",
    supported: true,
    providers: ["card", "mobile_money"]
  },
  XOF: {
    code: "XOF",
    name: "West African CFA Franc",
    symbol: "CFA",
    supported: true,
    providers: ["mobile_money"]
  },
  XAF: {
    code: "XAF", 
    name: "Central African CFA Franc",
    symbol: "FCFA",
    supported: true,
    providers: ["mobile_money"]
  },
  
  // Global Currencies
  USD: {
    code: "USD",
    name: "US Dollar",
    symbol: "$",
    supported: true,
    providers: ["card", "bank_transfer"]
  },
  EUR: {
    code: "EUR",
    name: "Euro",
    symbol: "€",
    supported: true,
    providers: ["card", "bank_transfer"]
  },
  GBP: {
    code: "GBP",
    name: "British Pound",
    symbol: "£",
    supported: true,
    providers: ["card", "bank_transfer"]
  }
};