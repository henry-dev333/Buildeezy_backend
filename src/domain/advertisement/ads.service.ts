// domain/advertisement/ads.service.ts - FIXED VERSION
import { EntityManager } from "typeorm";
import { AD_STATE, Advertisement } from "../../database/entity/Advertisement";
import StripeService from "../stripe/stripe.service";
import { PaystackService } from "../paystack/paystack.service";
import { StartButtonService } from "./../startbutton/startbutton.service";
import { STARTBUTTON_SUPPORTED_CURRENCIES } from "../startbutton/dto/startbutton.dto";
import { User } from "../../database/entity/User";
import { sendSimpleMail } from "../../services/mail";
import { Country } from "../../database/entity/Country";

export class AdsService {
  // StartButton support mapping - primary focus on African markets
  private static readonly STARTBUTTON_SUPPORT =
    STARTBUTTON_SUPPORTED_CURRENCIES;

  static calculateAdFee(
    professionalTypesLength: number,
    startDate: Date,
    endDate: Date,
    professionalTypes?: string[]
  ) {
    if (!startDate || !endDate) {
      throw new Error("Missing required parameters");
    }

    const baseFee = 0.5; // Base fee per day USD
    const reachTypeMultiplier = 0.1; // $0.1 per reach type
    const clientOnlyMultiplier = 0.5; // Fixed multiplier for client-only selection
    
    const msPerDay = 1000 * 60 * 60 * 24;
    const start = new Date(startDate).setHours(0, 0, 0, 0);
    const end = new Date(endDate).setHours(0, 0, 0, 0);
    const totalDays = Math.max(1, Math.round((end - start) / msPerDay) + 1);
    
    // Check if only "clients" is selected
    const isClientOnly = professionalTypes && 
      professionalTypes.length === 1 && 
      professionalTypes[0].toLowerCase() === 'clients';
    
    let fees: number;
    
    if (isClientOnly) {
      // Client-only formula: ($0.5 x No. of days) x 0.5
      fees = baseFee * totalDays * clientOnlyMultiplier;
    } else {
      // General formula: ($0.5 x No. of days) x ($0.1 x No. of reach types)
      const reachTypes = professionalTypesLength > 0 ? professionalTypesLength : 1;
      fees = baseFee * totalDays * (reachTypeMultiplier * reachTypes);
    }
    
    const servicesFees = fees * 0.029 + 0.3;

    return {
      totalDays,
      fees,
      servicesFees,
    };
  }

  // Get exchange rates
  static async getExchangeRates(): Promise<any> {
    try {
      const response = await fetch(
        "https://api.exchangerate-api.com/v4/latest/USD"
      );
      const data = await response.json();
      return data.rates;
    } catch (error) {
      console.error(
        "Failed to get exchange rates, using fallback rates:",
        error
      );
      // Fallback rates including African currencies
      return {
        GHS: 15.2, // Ghana Cedi
        KES: 129.5, // Kenyan Shilling
        UGX: 3700, // Ugandan Shilling
        TZS: 2350, // Tanzanian Shilling
        NGN: 1650, // Nigerian Naira
        ZAR: 18.5, // South African Rand
        RWF: 1380, // Rwandan Franc
        ZMW: 27.8, // Zambian Kwacha
        MWK: 1730, // Malawian Kwacha
        XOF: 620, // West African CFA Franc
        SLL: 22800, // Sierra Leonean Leone
        EUR: 0.93, // Euro
        GBP: 0.79, // British Pound
        INR: 85.12, // Indian Rupee (your existing fallback)
      };
    }
  }

  // FIXED: Handle user country as object instead of relation
  static async getUserCountryInfo(
    entityManager: EntityManager,
    userId: number
  ): Promise<{ country: any; currency: string; phoneCode: string }> {
    try {
      const user = await entityManager.getRepository(User).findOne({
        where: { id: userId },
        select: ["id", "phoneNumber", "country"],
      });

      // Handle country as object (your current structure)
      if (user?.country && typeof user.country === "object") {
        const countryObj = user.country as any;

        // Check if the country object has the expected properties
        if (countryObj.currency && countryObj.phoneCode) {
          return {
            country: countryObj,
            currency: countryObj.currency,
            phoneCode: countryObj.phoneCode,
          };
        }

        // If country object exists but missing properties, try to find Country by name/isoCode
        if (countryObj.name || countryObj.isoCode) {
          const countryEntity = await this.findCountryByNameOrCode(
            entityManager,
            countryObj.name || countryObj.isoCode
          );
          if (countryEntity) {
            return {
              country: countryEntity,
              currency: countryEntity.currency,
              phoneCode: countryEntity.phoneCode,
            };
          }
        }
      }

      // Fallback: detect from phone number
      if (user?.phoneNumber) {
        const detectedCountry = await this.detectCountryFromPhone(
          entityManager,
          user.phoneNumber
        );
        if (detectedCountry) {
          return {
            country: detectedCountry,
            currency: detectedCountry.currency,
            phoneCode: detectedCountry.phoneCode,
          };
        }
      }

      return { country: null, currency: "USD", phoneCode: "+1" };
    } catch (error) {
      console.error("Error getting user country info:", error);
      return { country: null, currency: "USD", phoneCode: "+1" };
    }
  }

  // Helper method to find country by name or ISO code
  static async findCountryByNameOrCode(
    entityManager: EntityManager,
    nameOrCode: string
  ): Promise<Country | null> {
    try {
      const countryRepo = entityManager.getRepository(Country);

      // Try to find by name first
      let country = await countryRepo.findOne({
        where: { name: nameOrCode },
      });

      // If not found, try by ISO code
      if (!country) {
        country = await countryRepo.findOne({
          where: { isoCode: nameOrCode },
        });
      }

      return country;
    } catch (error) {
      console.error("Error finding country by name or code:", error);
      return null;
    }
  }

  // Detect country from phone number
  static async detectCountryFromPhone(
    entityManager: EntityManager,
    phoneNumber: string
  ): Promise<Country | null> {
    if (!phoneNumber) return null;

    const cleanPhone = phoneNumber.startsWith("+")
      ? phoneNumber
      : `+${phoneNumber}`;

    try {
      const countries = await entityManager.getRepository(Country).find();
      const sortedCountries = countries
        .filter((country) => country.phoneCode)
        .sort((a, b) => b.phoneCode.length - a.phoneCode.length);

      for (const country of sortedCountries) {
        if (cleanPhone.startsWith(country.phoneCode)) {
          return country;
        }
      }

      return null;
    } catch (error) {
      console.error("Error detecting country from phone:", error);
      return null;
    }
  }

  // Convert currency
  static async convertCurrency(
    usdAmount: number,
    targetCurrency: string
  ): Promise<{ amount: number; rate: number; currency: string }> {
    if (targetCurrency === "USD") {
      return { amount: usdAmount, rate: 1, currency: "USD" };
    }

    const rates = await this.getExchangeRates();
    const rate = rates[targetCurrency] || 1;
    const convertedAmount = Number((usdAmount * rate).toFixed(2));

    return {
      amount: convertedAmount,
      rate,
      currency: targetCurrency,
    };
  }

  // ✅ FIXED - Helper function to map StartButton status to your internal status
  private static mapStartButtonStatus(startButtonStatus: string): string {
    switch (startButtonStatus) {
      case "verified": // Payment received and verified by processor
      case "successful": // Settled and funds in available balance
        return "paid";

      case "failed": // Transaction attempted but failed
      case "abandoned": // Transaction initiated but never completed
        return "failed";

      case "initiated": // Transaction has been initiated
      case "pending": // Transaction has been acknowledged
      case "ongoing": // Waiting for customer authorization (not in your list but in docs)
      default:
        return "pending";
    }
  }

  static async requestAdPayment(
    entityManager: EntityManager,
    adId: string,
    paymentMethodProvider: string,
    userId: number,
    userCurrency?: string,
    professionalTypes?: string[],
    professionalTypesLength?: number
  ) {
    const adRepo = entityManager.getRepository(Advertisement);
    const ad = await adRepo.findOne({ where: { id: adId } });

    if (!ad) {
      throw new Error("Advertisement not found");
    }

    if (!ad.startAt || !ad.expireAt) {
      throw new Error("Advertisement start date and end date are required");
    }

    let calculationLength = 1; // Default

    if (professionalTypesLength) {
      calculationLength = professionalTypesLength;
    } else if (professionalTypes && Array.isArray(professionalTypes)) {
      calculationLength = professionalTypes.length;
    } else if (
      ad.professionalType &&
      Array.isArray(ad.professionalType) &&
      ad.professionalType.length > 0
    ) {
      calculationLength = ad.professionalType.length;
    } else if (
      ad.audience &&
      Array.isArray(ad.audience) &&
      ad.audience.length > 0
    ) {
      calculationLength = ad.audience.length;
    }

    const user = await entityManager.getRepository(User).findOne({
      where: { id: userId },
      select: ["email", "phoneNumber", "firstName", "lastName"],
    });

    if (!user) {
      throw new Error("User not found");
    }

    const userEmail = user.email;

    // Get user's country and currency info
    const countryInfo = await this.getUserCountryInfo(entityManager, userId);
    const targetCurrency = userCurrency || countryInfo.currency;

    // Calculate base fees in USD
    const { totalDays, fees, servicesFees } = this.calculateAdFee(
      calculationLength,
      ad.startAt,
      ad.expireAt,
      professionalTypes || ad.professionalType || ad.audience
    );

    const totalUSD = fees + servicesFees;

    if (paymentMethodProvider === "stripe") {
      const stripeCheckout = await StripeService.createCheckoutLink({
        amount: fees,
        serviceCharge: servicesFees,
        currency: "usd",
        successUrl: `${process.env.FRONTEND_URL}/ads/${adId}/success`,
        cancelUrl: `${process.env.FRONTEND_URL}/post-an-ad`,
        metadata: {
          adId: ad.id,
          paymentMethodProvider: paymentMethodProvider,
        },
        email: userEmail,
      });

      ad.paymentDetailRequest = stripeCheckout;
      ad.totalDays = totalDays;
      ad.totalBudget = fees;
      ad.totalServiceFees = servicesFees;
      ad.paymentId = stripeCheckout.id;
      ad.paymentMethodProvider = paymentMethodProvider;
    } else if (paymentMethodProvider === "paystack") {
      // DEPRECATED: Keep for backward compatibility only
      const conversion = await this.convertCurrency(totalUSD, targetCurrency);
      const reference = `ad_ps_${adId}_${Date.now()}`;

      const paystackPayment = await PaystackService.initializePayment({
        email: userEmail,
        amount: Math.round(conversion.amount * 100),
        currency: conversion.currency,
        reference: reference,
        callback_url: `${process.env.FRONTEND_URL}/ads/${adId}/success`,
        metadata: {
          adId: ad.id,
          paymentMethodProvider: paymentMethodProvider,
          userId: userId,
          originalUSDAmount: totalUSD,
          exchangeRate: conversion.rate,
          conversionTimestamp: new Date().toISOString(),
        },
        channels: [
          "card",
          "bank",
          "ussd",
          "qr",
          "mobile_money",
          "bank_transfer",
        ],
      });

      ad.paymentDetailRequest = paystackPayment.data;
      ad.totalDays = totalDays;
      ad.totalBudget = fees;
      ad.totalServiceFees = servicesFees;
      ad.localCurrencyAmount = conversion.amount;
      ad.exchangeRate = conversion.rate;
      ad.paymentCurrency = conversion.currency;
      ad.paymentId = reference;
      ad.paymentMethodProvider = paymentMethodProvider;
    } else if (paymentMethodProvider === "startbutton") {
      // NEW: StartButton integration
      const finalCurrency = userCurrency || countryInfo.currency;

      // Validate StartButton currency support
      if (!StartButtonService.isCurrencySupported(finalCurrency)) {
        const supportedCurrencies = Object.keys(
          STARTBUTTON_SUPPORTED_CURRENCIES
        ).filter((curr) => STARTBUTTON_SUPPORTED_CURRENCIES[curr].supported);
        throw new Error(
          `StartButton payment not supported for ${finalCurrency}. ` +
            `Supported currencies: ${supportedCurrencies.join(", ")}`
        );
      }

      const conversion = await this.convertCurrency(totalUSD, finalCurrency);
      const reference = `ad_sb_${adId}_${Date.now()}`;

      const startButtonPayment = await StartButtonService.initializePayment({
        amount: Math.round(conversion.amount * 100), // In fractional units
        currency: conversion.currency,
        email: userEmail, // Direct email field
        reference: reference,
        metadata: {
          adId: ad.id,
          paymentMethodProvider: paymentMethodProvider,
          userId: userId,
          originalUSDAmount: totalUSD,
          exchangeRate: conversion.rate,
          conversionTimestamp: new Date().toISOString(),
        },
        redirectUrl: `${process.env.FRONTEND_URL}/ads/${adId}/success`,
        webhookUrl: `${process.env.BACKEND_URL}/startbutton-webhook`,
      });

      if (!startButtonPayment.success || !startButtonPayment.data) {
        throw new Error(
          startButtonPayment.message ||
            "Failed to initialize StartButton payment"
        );
      }

      ad.paymentDetailRequest = {
        url: startButtonPayment.data,
        reference: reference,
      };
      ad.totalDays = totalDays;
      ad.totalBudget = fees;
      ad.totalServiceFees = servicesFees;
      ad.localCurrencyAmount = conversion.amount;
      ad.exchangeRate = conversion.rate;
      ad.paymentCurrency = conversion.currency;
      ad.paymentId = reference;
      ad.paymentMethodProvider = paymentMethodProvider;
    } else {
      throw new Error(
        `Unsupported payment method provider: ${paymentMethodProvider}. Supported methods: stripe, startbutton`
      );
    }

    ad.paymentStatus = "unpaid";
    ad.state = AD_STATE.PENDING;
    await entityManager.save(Advertisement, ad);

    return {
      success: true,
      message: "Ad payment request created successfully",
      paymentDetailRequest: ad.paymentDetailRequest,
      paymentMethodProvider: ad.paymentMethodProvider,
      advertisement: ad,
      currencyInfo: ad.paymentCurrency
        ? {
            originalUSD: totalUSD,
            localAmount: ad.localCurrencyAmount || totalUSD,
            currency: ad.paymentCurrency,
            exchangeRate: ad.exchangeRate || 1,
            countryDetected: countryInfo.country?.name,
            supportsStartButton: StartButtonService.isCurrencySupported(
              ad.paymentCurrency
            ),
          }
        : undefined,
    };
  }

  // ✅ FIXED - Updated to handle new StartButton response format
  static async confirmAdPayment(entityManager: EntityManager, adId: string) {
    const adRepo = entityManager.getRepository(Advertisement);
    const ad = await adRepo.findOne({ where: { id: adId } });

    if (!ad) {
      throw new Error("Advertisement not found");
    }

    if (!ad.paymentId) {
      throw new Error("No payment ID found for this advertisement");
    }

    try {
      if (ad.paymentMethodProvider === "stripe") {
        const session = await StripeService.handleCheckoutSession(ad.paymentId);
        if (!session) {
          throw new Error("Session not found");
        }

        ad.paymentStatus = session.paymentStatus;
        ad.paymentData = session;
      } else if (ad.paymentMethodProvider === "paystack") {
        // DEPRECATED: Keep for backward compatibility
        console.log(
          `Verifying Paystack payment with reference: ${ad.paymentId}`
        );

        const verification = await PaystackService.verifyPayment(ad.paymentId);

        if (verification.status && verification.data) {
          const verificationData = verification.data;
          ad.paymentStatus =
            verificationData.status === "success" ? "paid" : "unpaid";
          ad.paymentData = verificationData;

          console.log(
            `Paystack payment verification result: ${verificationData.status}`
          );
        } else {
          console.log("Paystack payment verification failed");
          ad.paymentStatus = "pending";
          ad.paymentData = { error: "Payment still pending or not found" };
        }
      } else if (ad.paymentMethodProvider === "startbutton") {
        // ✅ FIXED - StartButton payment verification with new response format
        console.log(
          `Verifying StartButton payment with reference: ${ad.paymentId}`
        );

        const verification = await StartButtonService.verifyPayment(
          ad.paymentId
        );

        if (verification.success && verification.data && verification.data.transaction) {
          const transactionData = verification.data.transaction;

          // Use the helper function for consistent mapping with correct field
          ad.paymentStatus = this.mapStartButtonStatus(transactionData.status);
          ad.paymentData = transactionData;

          console.log(
            `StartButton payment verification result: ${transactionData.status} -> ${ad.paymentStatus}`
          );

          // Activate ad only when payment is actually received (verified or successful)
          if (
            transactionData.status === "verified" ||
            transactionData.status === "successful"
          ) {
            ad.state = "ACTIVE";
          }
        } else {
          console.log(
            "StartButton payment verification failed, might still be pending"
          );
          ad.paymentStatus = "pending";
          ad.paymentData = { error: "Payment still pending or not found" };
        }
      }

      await entityManager.save(Advertisement, ad);

      // Best-effort: notify advertisement owner about payment result
      try {
        const owner = await entityManager.getRepository(User).findOne({ where: { id: ad.authorId }, select: ["id", "email", "firstName", "lastName"] });
        if (owner && owner.email) {
          const userName = `${owner.firstName || ''} ${owner.lastName || ''}`.trim() || 'User'
          const status = ad.paymentStatus || 'unknown'
          const html = `
            <p>Hi ${userName},</p>
            <p>Your payment for the advertisement with business name <strong>${(ad as Advertisement).businessName || ad.id}</strong> has a status of <strong>${status}</strong>.</p>
            <p>Message: ${ad.paymentData?.message || ad.paymentData?.gateway_response || ''}</p>
            <p>Thank you for using Buildeezy.</p>
          `

          sendSimpleMail({ to: owner.email, subject: `Ad payment ${status}`, html }).catch(err => {
            console.error('[AdsService] Failed to send payment notification email:', err)
          })
        }
      } catch (err) {
        console.error('[AdsService] Error attempting to notify owner about payment:', err)
      }

      return {
        success: true,
        message: "Ad payment confirmed successfully",
        advertisement: ad,
        paymentStatus: ad.paymentStatus,
      };
    } catch (error) {
      console.error("Payment confirmation error:", error);

      if (
        (ad.paymentMethodProvider === "startbutton" ||
          ad.paymentMethodProvider === "paystack") &&
        (error.message.includes("Transaction reference not found") ||
          error.message.includes("Payment not found") ||
          error.message.includes("Transaction not found"))
      ) {
        ad.paymentStatus = "pending";
        ad.paymentData = {
          error: "Payment still processing",
          message: `${ad.paymentMethodProvider} payments can take time to process`,
        };

        await entityManager.save(Advertisement, ad);

        return {
          success: false,
          message:
            "Payment is still being processed. Please try again in a few minutes.",
          advertisement: ad,
          paymentStatus: "pending",
        };
      }

      throw error;
    }
  }

  // ✅ FIXED - Updated to handle new StartButton response format
  static async checkAdPaymentStatus(
    entityManager: EntityManager,
    adId: string
  ) {
    const adRepo = entityManager.getRepository(Advertisement);
    const ad = await adRepo.findOne({ where: { id: adId } });

    if (!ad) {
      throw new Error("Advertisement not found");
    }

    if (!ad.paymentId) {
      return {
        success: false,
        message: "No payment initiated for this advertisement",
        paymentStatus: "not_initiated",
      };
    }

    try {
      if (ad.paymentMethodProvider === "paystack") {
        // DEPRECATED: Keep for backward compatibility
        const verification = await PaystackService.verifyPayment(ad.paymentId);

        if (verification.status && verification.data) {
          return {
            success: true,
            paymentStatus: verification.data.status,
            paymentData: verification.data,
          };
        }
      } else if (ad.paymentMethodProvider === "startbutton") {
        // ✅ FIXED - StartButton payment status check with correct response format
        const verification = await StartButtonService.verifyPayment(
          ad.paymentId
        );

        if (verification.success && verification.data && verification.data.transaction) {
          return {
            success: true,
            paymentStatus: verification.data.transaction.status,
            paymentData: verification.data.transaction,
          };
        }
      }

      return {
        success: false,
        message: "Payment status could not be determined",
        paymentStatus: "unknown",
      };
    } catch (error) {
      return {
        success: false,
        message: error.message,
        paymentStatus: "error",
      };
    }
  }

  // UPDATED: Focus on StartButton as primary payment method for African markets
  static async getAvailablePaymentMethods(
    entityManager: EntityManager,
    userId: number
  ) {
    const countryInfo = await this.getUserCountryInfo(entityManager, userId);
    const currency = countryInfo.currency;
    const startButtonSupportInfo = STARTBUTTON_SUPPORTED_CURRENCIES[currency];

    return {
      stripe: {
        available: true,
        currency: "USD",
        name: "Credit/Debit Card (Stripe)",
      },
      startbutton: {
        available: !!startButtonSupportInfo?.supported,
        currency: currency,
        name: `StartButton Payment (${currency})`,
        providers: startButtonSupportInfo?.providers || [],
        recommended: !!startButtonSupportInfo?.supported, // Recommend for African markets
      },
      // DEPRECATED: Keep Paystack for backward compatibility but not recommended
      paystack: {
        available: false, // Disable by default in favor of StartButton
        currency: currency,
        name: `Legacy Paystack (${currency})`,
        deprecated: true,
      },
      userInfo: {
        country: countryInfo.country?.name,
        currency: currency,
        phoneCode: countryInfo.phoneCode,
        region: this.detectRegion(currency),
      },
    };
  }

  // Helper method to detect region based on currency
  private static detectRegion(currency: string): string {
    const africanCurrencies = [
      "GHS",
      "KES",
      "UGX",
      "TZS",
      "NGN",
      "ZAR",
      "RWF",
      "ZMW",
      "MWK",
      "XOF",
      "SLL",
    ];
    if (africanCurrencies.includes(currency)) {
      return "Africa";
    }
    if (["EUR", "GBP"].includes(currency)) {
      return "Europe";
    }
    if (currency === "USD") {
      return "North America";
    }
    return "Other";
  }

  static async previewPaymentAmounts(
    entityManager: EntityManager,
    userId: number,
    professionalTypesLength: number,
    startDate: Date,
    endDate: Date,
    professionalTypes?: string[]
  ) {
    const { fees, servicesFees, totalDays } = this.calculateAdFee(
      professionalTypesLength,
      startDate,
      endDate,
      professionalTypes
    );

    const totalUSD = fees + servicesFees;
    const countryInfo = await this.getUserCountryInfo(entityManager, userId);
    const userCurrency = countryInfo.currency;

    const conversion = await this.convertCurrency(totalUSD, userCurrency);
    const startButtonSupportInfo =
      STARTBUTTON_SUPPORTED_CURRENCIES[userCurrency];

    return {
      totalDays,
      breakdown: {
        fees,
        servicesFees,
        total: totalUSD,
      },
      usd: {
        amount: totalUSD,
        currency: "USD",
        symbol: "$",
      },
      local: {
        amount: conversion.amount,
        currency: conversion.currency,
        symbol: startButtonSupportInfo?.symbol || conversion.currency,
        rate: conversion.rate,
      },
      country: countryInfo.country?.name,
      supportsStartButton: startButtonSupportInfo?.supported || false,
      startButtonProviders: startButtonSupportInfo?.providers || [],
      region: this.detectRegion(userCurrency),
    };
  }
}