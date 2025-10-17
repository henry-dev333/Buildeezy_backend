// StartButton Transfer/Payout Service
import { config } from "../../../domain/token/key";

export class StartButtonPayoutService {
  private static readonly BASE_URL = process.env.STARTBUTTON_API_URL || 'https://api-dev.startbutton.tech';
  private static readonly API_KEY = config.startButtonSecretKey;

  // Get supported banks for a currency
  static async getBankList(currency: string, type = 'bank', countryCode?: string) {
    try {
      let url = `${this.BASE_URL}/bank/list/${currency}?type=${type}`;
      if (countryCode) {
        url += `&countryCode=${countryCode}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to fetch bank list');
      }

      return {
        success: true,
        banks: result.data,
        message: result.message
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        banks: []
      };
    }
  }

  // Verify account name before transfer
  static async verifyAccount(bankCode: string, accountNumber: string, countryCode: string) {
    try {
      const response = await fetch(
        `${this.BASE_URL}/bank/verify?bankCode=${bankCode}&accountNumber=${accountNumber}&countryCode=${countryCode}`,
        {
          headers: {
            'Authorization': `Bearer ${this.API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Account verification failed');
      }

      return {
        success: true,
        accountName: result.data.account_name,
        accountNumber: result.data.account_number,
        verified: true
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        verified: false
      };
    }
  }

  // Bank Transfer
  static async transferToBank(transferData: {
    amount: number;
    currency: string;
    country: string;
    bankCode: string;
    accountNumber: string;
    accountName?: string;
    reference?: string;
    webhookUrl?: string;
  }) {
    try {
      const payload = {
        amount: Math.round(transferData.amount * 100), // Convert to fractional units
        currency: transferData.currency,
        country: transferData.country,
        bankCode: transferData.bankCode,
        accountNumber: transferData.accountNumber,
        ...(transferData.accountName && { accountName: transferData.accountName }),
        ...(transferData.reference && { reference: transferData.reference }),
        ...(transferData.webhookUrl && { webhookUrl: transferData.webhookUrl })
      };

      const response = await fetch(`${this.BASE_URL}/transaction/transfer`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Bank transfer failed');
      }

      return {
        success: true,
        transferId: result.data?.reference || `transfer_${Date.now()}`,
        status: 'processing',
        message: result.message
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        transferId: null
      };
    }
  }

  // Mobile Money Transfer
  static async transferToMobileMoney(transferData: {
    amount: number;
    currency: string;
    country: string;
    MNO: string; // Mobile Network Operator (MTN, AIRTEL, etc.)
    msisdn: string; // Phone number
    reference?: string;
    webhookUrl?: string;
    recipientFirstName?: string;
    recipientLastName?: string;
  }) {
    try {
      const payload = {
        amount: Math.round(transferData.amount * 100), // Convert to fractional units
        currency: transferData.currency,
        country: transferData.country,
        MNO: transferData.MNO,
        msisdn: transferData.msisdn,
        ...(transferData.reference && { reference: transferData.reference }),
        ...(transferData.webhookUrl && { webhookUrl: transferData.webhookUrl }),
        ...(transferData.recipientFirstName && { recipientFirstName: transferData.recipientFirstName }),
        ...(transferData.recipientLastName && { recipientLastName: transferData.recipientLastName })
      };

      const response = await fetch(`${this.BASE_URL}/transaction/transfer`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Mobile money transfer failed');
      }

      return {
        success: true,
        transferId: result.data?.reference || `momo_transfer_${Date.now()}`,
        status: 'processing',
        message: result.message
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        transferId: null
      };
    }
  }

  // Get wallet balance - NEW METHOD
  static async getWalletBalance(currency?: string) {
    try {
      let url = `${this.BASE_URL}/wallet/balance`;
      if (currency) {
        url += `?currency=${currency}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to fetch wallet balance');
      }

      return {
        success: true,
        balances: result.data || [],
        message: result.message || 'Wallet balance retrieved successfully'
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        balances: []
      };
    }
  }

  // Get wallet transactions - NEW METHOD
  static async getWalletTransactions(currency: string, page = 1, limit = 10) {
    try {
      const url = `${this.BASE_URL}/wallet/transactions?currency=${currency}&page=${page}&limit=${limit}`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to fetch wallet transactions');
      }

      return {
        success: true,
        transactions: result.data || [],
        pagination: result.pagination || {
          page,
          limit,
          total: 0,
          totalPages: 0
        },
        message: result.message || 'Wallet transactions retrieved successfully'
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        transactions: [],
        pagination: { page, limit, total: 0, totalPages: 0 }
      };
    }
  }

  // Check wallet balance for specific currency - NEW METHOD
  static async getCurrencyBalance(currency: string) {
    try {
      const result = await this.getWalletBalance(currency);
      
      if (result.success && result.balances.length > 0) {
        const balance = result.balances.find((b: any) => b.currency === currency);
        return {
          success: true,
          balance: balance || null,
          available: balance?.availableBalance || 0,
          ledger: balance?.ledgerBalance || 0,
          pending: balance?.pendingBalance || 0
        };
      }

      return {
        success: false,
        error: result.error || 'Currency balance not found',
        balance: null,
        available: 0,
        ledger: 0,
        pending: 0
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        balance: null,
        available: 0,
        ledger: 0,
        pending: 0
      };
    }
  }

  // Get mobile money operators for currency
  static getMobileMoneyOperators(currency: string, country: string) {
    const operators = {
      'NGN': { // Nigeria - No mobile money in StartButton for NGN
        operators: [],
        supported: false
      },
      'GHS': { // Ghana
        operators: [
          { code: 'MTN', name: 'MTN Mobile Money' },
          { code: 'VODAFONE', name: 'Vodafone Cash' },
          { code: 'TIGO', name: 'Tigo Cash' }
        ],
        supported: true
      },
      'KES': { // Kenya
        operators: [
          { code: 'MPESA', name: 'M-Pesa' },
          { code: 'AIRTEL', name: 'Airtel Money' }
        ],
        supported: true
      },
      'UGX': { // Uganda
        operators: [
          { code: 'MTN', name: 'MTN Mobile Money' },
          { code: 'AIRTEL', name: 'Airtel Money' }
        ],
        supported: true
      },
      'RWF': { // Rwanda
        operators: [
          { code: 'MTN', name: 'MTN Mobile Money' }
        ],
        supported: true
      },
      'TZS': { // Tanzania
        operators: [
          { code: 'MTN', name: 'MTN Mobile Money' }
        ],
        supported: true
      },
      'ZMW': { // Zambia
        operators: [
          { code: 'zm_airtel', name: 'Airtel Money' }
        ],
        supported: true
      },
      'XOF': { // West Africa
        operators: [
          { code: 'ORANGE_CI', name: 'Orange Money' }
        ],
        supported: true
      },
      'ZAR': { // South Africa - No mobile money
        operators: [],
        supported: false
      }
    };

    return operators[currency] || { operators: [], supported: false };
  }

  // Check which payout methods are available for a currency
  static getPayoutMethods(currency: string) {
    const payoutMethods = {
      'NGN': ['bank'],
      'GHS': ['bank', 'mobile_money'],
      'ZAR': ['bank'],
      'KES': ['bank', 'mobile_money'],
      'UGX': ['mobile_money'],
      'RWF': ['mobile_money'],
      'TZS': ['mobile_money'],
      'ZMW': ['mobile_money'],
      'XOF': ['mobile_money']
    };

    return payoutMethods[currency] || [];
  }

  // Check if user has sufficient balance for transfer - NEW METHOD
  static async checkSufficientBalance(currency: string, amount: number) {
    try {
      const balanceResult = await this.getCurrencyBalance(currency);
      
      if (balanceResult.success && balanceResult.balance) {
        const availableBalance = balanceResult.available;
        const hasBalance = availableBalance >= amount;
        
        return {
          success: true,
          hasBalance,
          availableBalance,
          requiredAmount: amount,
          shortfall: hasBalance ? 0 : amount - availableBalance
        };
      }

      return {
        success: false,
        error: balanceResult.error,
        hasBalance: false,
        availableBalance: 0,
        requiredAmount: amount,
        shortfall: amount
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        hasBalance: false,
        availableBalance: 0,
        requiredAmount: amount,
        shortfall: amount
      };
    }
  }

  // Format currency amount for display - NEW METHOD
  static formatCurrencyAmount(amount: number, currency: string) {
    const currencySymbols = {
      'NGN': '₦',
      'GHS': 'GH₵',
      'ZAR': 'R',
      'KES': 'KSh',
      'UGX': 'USh',
      'RWF': 'RF',
      'TZS': 'TSh',
      'ZMW': 'ZK',
      'XOF': 'CFA'
    };

    const symbol = currencySymbols[currency] || currency;
    return `${symbol} ${amount.toLocaleString()}`;
  }
}