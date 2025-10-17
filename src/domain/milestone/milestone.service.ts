import { EntityManager } from "typeorm";
import { Milestone, MILESTONE_STATE } from "../../database/entity/Milestone";
import StripeService from "../stripe/stripe.service";
import { PaystackService } from "../paystack/paystack.service";
import { StartButtonService } from "../startbutton/startbutton.service";
import { STARTBUTTON_SUPPORTED_CURRENCIES } from "../startbutton/dto/startbutton.dto";
import { User } from "../../database/entity/User";
import { Country } from "../../database/entity/Country";
import { sendSimpleMail } from "../../services/mail";

export class MilestoneService {
  // Helper function to map StartButton status to internal status (from ads service)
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
      case "ongoing": // Waiting for customer authorization
      default:
        return "pending";
    }
  }

  static async findMilestone(
    entityManager: EntityManager,
    milestoneId: string
  ) {
    const milestoneRepo = entityManager.getRepository(Milestone);

    const milestone = await milestoneRepo.findOne({
      where: { id: milestoneId },
      relations: { job: true, paymentAndDispute: true, contractor: true },
    });

    if (!milestone) {
      throw new Error("Milestone not found");
    }
    return milestone;
  }

  // Get user's country and currency info (similar to AdsService)
  static async getUserCountryInfo(
    entityManager: EntityManager,
    userId: number
  ): Promise<{ country: any; currency: string; phoneCode: string }> {
    try {
      const user = await entityManager.getRepository(User).findOne({
        where: { id: userId },
        select: ["id", "phoneNumber", "country"],
      });

      // Handle country as object
      if (user?.country && typeof user.country === "object") {
        const countryObj = user.country as any;

        if (countryObj.currency && countryObj.phoneCode) {
          return {
            country: countryObj,
            currency: countryObj.currency,
            phoneCode: countryObj.phoneCode,
          };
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
      return {
        GHS: 15.2,
        KES: 129.5,
        UGX: 3700,
        TZS: 2350,
        NGN: 1650,
        ZAR: 18.5,
        RWF: 1380,
        ZMW: 27.8,
        MWK: 1730,
        XOF: 620,
        SLL: 22800,
        EUR: 0.93,
        GBP: 0.79,
        INR: 85.12,
      };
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

  static async requestActivatedMilestone(
    entityManager: EntityManager,
    milestoneId: string,
    paymentMethodProvider: string,
    userId: number,
    userCurrency?: string
  ) {
    const milestone = await this.findMilestone(entityManager, milestoneId);
    const userRepo = entityManager.getRepository(User);
    let clientUser = await userRepo.findOne({
      where: { id: milestone.job.authorId },
    });

    const user = await entityManager.getRepository(User).findOne({
      where: { id: userId },
      select: ["email", "phoneNumber", "firstName", "lastName"],
    });

    if (!user) {
      throw new Error("User not found");
    }

    const userEmail = user.email;
    const userPhone = user.phoneNumber;

    // Get user's country and currency info
    const countryInfo = await this.getUserCountryInfo(entityManager, userId);
    const targetCurrency = userCurrency || countryInfo.currency;

    let countryCode = "US";
    if (
      clientUser.country &&
      typeof clientUser.country === "object" &&
      "code" in clientUser.country
    ) {
      countryCode = (clientUser.country as any).code || "US";
    }

    const { fees, servicesFees, total, totalAmount } =
      this.calculateMilestoneFee(parseFloat(milestone.amount));
    const totalUSD = fees + totalAmount + servicesFees;

    // Auto-create Stripe account for client if needed (for Stripe payments)
    if (
      paymentMethodProvider === "stripe" &&
      (!clientUser?.stripeAccountId || clientUser.stripeAccountId === null)
    ) {
      const stripeDto = {
        userId: clientUser.id,
        email: clientUser.email,
        fullName:
          clientUser.firstName +
          (clientUser.lastName ? " " + clientUser.lastName : ""),
        country: countryCode,
      };
      await StripeService.createStripeAccount(stripeDto, entityManager);
      clientUser = await userRepo.findOne({
        where: { id: milestone.job.authorId },
      });
    }

    if (paymentMethodProvider === "stripe") {
      milestone.paymentMethodProvider = paymentMethodProvider;

      const stripeCheckout = await StripeService.createCheckoutLink({
        amount: fees + totalAmount,
        serviceCharge: servicesFees,
        currency: milestone.currency || "usd",
        successUrl: `${process.env.FRONTEND_URL}/milestone/${milestoneId}/success?jobId=${milestone.job.id}`,
        cancelUrl: `${process.env.FRONTEND_URL}/my-contracts/view/${milestone.job.id}`,
        metadata: {
          milestoneId: milestone.id,
          jobId: milestone.jobId,
          paymentMethodProvider: milestone.paymentMethodProvider,
        },
        email: userEmail,
      });

      milestone.serviceFees = servicesFees.toString();
      milestone.platformFees = fees.toString();
      milestone.totalAmount = total.toString();
      milestone.paymentDetailRequest = stripeCheckout;
      milestone.paymentId = stripeCheckout.id;
    } else if (paymentMethodProvider === "paystack") {
      milestone.paymentMethodProvider = paymentMethodProvider;

      const conversion = await this.convertCurrency(totalUSD, targetCurrency);
      const reference = `milestone_ps_${milestoneId}_${Date.now()}`;

      const paystackPayment = await PaystackService.initializePayment({
        email: userEmail,
        amount: Math.round(conversion.amount * 100), // Convert to kobo
        currency: conversion.currency,
        reference: reference,
        callback_url: `${process.env.FRONTEND_URL}/milestone/${milestoneId}/success?jobId=${milestone.job.id}`,
        metadata: {
          milestoneId: milestone.id,
          jobId: milestone.jobId,
          paymentMethodProvider: milestone.paymentMethodProvider,
          userId: userId,
          originalUSDAmount: totalUSD,
          exchangeRate: conversion.rate,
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

      milestone.serviceFees = servicesFees.toString();
      milestone.platformFees = fees.toString();
      milestone.totalAmount = total.toString();
      milestone.paymentDetailRequest = paystackPayment.data;
      milestone.paymentId = reference;
      milestone.localCurrencyAmount = conversion.amount;
      milestone.exchangeRate = conversion.rate;
      milestone.paymentCurrency = conversion.currency;
    } else if (paymentMethodProvider === "startbutton") {
      // NEW: StartButton integration for milestones
      milestone.paymentMethodProvider = paymentMethodProvider;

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
      const reference = `milestone_sb_${milestoneId}_${Date.now()}`;

      const startButtonPayment = await StartButtonService.initializePayment({
        amount: Math.round(conversion.amount * 100), // In fractional units
        currency: conversion.currency,
        email: userEmail, // Direct email field
        reference: reference,
        metadata: {
          milestoneId: milestone.id,
          jobId: milestone.jobId,
          paymentMethodProvider: paymentMethodProvider,
          userId: userId,
          originalUSDAmount: totalUSD,
          exchangeRate: conversion.rate,
          conversionTimestamp: new Date().toISOString(),
        },
        redirectUrl: `${process.env.FRONTEND_URL}/milestone/${milestoneId}/success?jobId=${milestone.job.id}`,
        webhookUrl: `${process.env.BACKEND_URL}/startbutton-webhook`,
      });

      if (!startButtonPayment.success || !startButtonPayment.data) {
        throw new Error(
          startButtonPayment.message ||
            "Failed to initialize StartButton payment"
        );
      }

      milestone.serviceFees = servicesFees.toString();
      milestone.platformFees = fees.toString();
      milestone.totalAmount = total.toString();
      milestone.paymentDetailRequest = {
        url: startButtonPayment.data,
        reference: reference,
      };
      milestone.paymentId = reference;
      milestone.localCurrencyAmount = conversion.amount;
      milestone.exchangeRate = conversion.rate;
      milestone.paymentCurrency = conversion.currency;
    } else {
      throw new Error(
        `Unsupported payment method provider: ${paymentMethodProvider}. Supported methods: stripe, paystack, startbutton`
      );
    }

    milestone.paymentStatus = "unpaid";
    milestone.state = MILESTONE_STATE.PENDING_PAYMENT;

    
    await entityManager.save(Milestone, milestone);

    return {
      success: true,
      message: "Milestone payment request created successfully",
      paymentDetailRequest: milestone.paymentDetailRequest,
      paymentMethodProvider: milestone.paymentMethodProvider,
      milestone: milestone,
    };
  }


  static async confirmMilestonePayment(
    entityManager: EntityManager,
    milestoneId: string
  ) {
    const milestone = await this.findMilestone(entityManager, milestoneId);
    if (!milestone) {
      throw new Error("Milestone not found");
    }

    try {
      if (milestone.paymentMethodProvider === "stripe") {
        const session = await StripeService.handleCheckoutSession(
          milestone.paymentId
        );
        if (!session) {
          throw new Error("Session not found");
        }

        milestone.paymentStatus = session.paymentStatus;
        milestone.paymentDetails = session;
      } else if (milestone.paymentMethodProvider === "paystack") {
        const verification = await PaystackService.verifyPayment(
          milestone.paymentId
        );

        if (verification.status && verification.data) {
          const verificationData = verification.data;
          milestone.paymentStatus =
            verificationData.status === "success" ? "paid" : "unpaid";
          milestone.paymentDetails = verificationData;
        } else {
          milestone.paymentStatus = "pending";
          milestone.paymentDetails = {
            error: "Payment still pending or not found",
          };
        }
      } else if (milestone.paymentMethodProvider === "startbutton") {
        // NEW: StartButton payment verification using ads service pattern
        console.log(
          `Verifying StartButton payment with reference: ${milestone.paymentId}`
        );

        const verification = await StartButtonService.verifyPayment(
          milestone.paymentId
        );

        if (verification.success && verification.data && verification.data.transaction) {
          const transactionData = verification.data.transaction;

          // Use the same status mapping logic as ads service
          milestone.paymentStatus = this.mapStartButtonStatus(transactionData.status);
          milestone.paymentDetails = transactionData;

          console.log(
            `StartButton payment verification result: ${transactionData.status} -> ${milestone.paymentStatus}`
          );
        } else {
          console.log(
            "StartButton payment verification failed, might still be pending"
          );
          milestone.paymentStatus = "pending";
          milestone.paymentDetails = {
            error: "Payment still pending or not found",
          };
        }
      }

      if (milestone.paymentStatus === "paid") {
        milestone.state = MILESTONE_STATE.ACTIVE;
      }

      await entityManager.save(Milestone, milestone);

      // Best-effort notification to client and contractor about payment result
      try {
        const userRepo = entityManager.getRepository(User);
        const client = await userRepo.findOne({
          where: { id: milestone.job.authorId },
          select: ["id", "email", "firstName", "lastName"],
        });

        let contractor = null as any;
        if (milestone.contractor && (milestone.contractor as any).id) {
          contractor = await userRepo.findOne({
            where: { id: (milestone.contractor as any).id },
            select: ["id", "email", "firstName", "lastName"],
          });
        }

        const status = milestone.paymentStatus || "unknown";

        if (client && client.email) {
          const name = `${client.firstName || ''} ${client.lastName || ''}`.trim() || 'User';
          const jobTitle = (milestone.job && (milestone.job.title || (milestone.job as any).description)) || `Job ${milestone.job?.id || ''}`;
          const milestoneTitle = milestone.title || `Milestone for ${jobTitle}`;
          const amount = milestone.amount ? `$${parseFloat(milestone.amount).toFixed(2)}` : '';
          const html = `
            <p>Hi ${name},</p>
            <p>Your payment for milestone <strong>${milestoneTitle}</strong> on job <strong>${jobTitle}</strong> has a status of <strong>${status}</strong>.</p>
            <p>Amount: <strong>${amount}</strong></p>
            <p>Message: ${milestone.paymentDetails?.message || milestone.paymentDetails?.gateway_response || ''}</p>
            <p>Thank you for using Buildeezy.</p>
          `;

          sendSimpleMail({ to: client.email, subject: `Milestone payment ${status}`, html }).catch(err => {
            console.error('[MilestoneService] Failed to send payment notification to client:', err);
          });
        }

        if (contractor && contractor.email) {
          const name = `${contractor.firstName || ''} ${contractor.lastName || ''}`.trim() || 'User';
          const jobTitle = (milestone.job && (milestone.job.title || (milestone.job as any).description)) || `Job ${milestone.job?.id || ''}`;
          const milestoneTitle = milestone.title || `Milestone for ${jobTitle}`;
          const amount = milestone.amount ? `$${parseFloat(milestone.amount).toFixed(2)}` : '';
          const html = `
            <p>Hi ${name},</p>
            <p>The payment for milestone <strong>${milestoneTitle}</strong> on job <strong>${jobTitle}</strong> has a status of <strong>${status}</strong>. This may affect when the milestone becomes active.</p>
            <p>Amount: <strong>${amount}</strong></p>
            <p>Thank you for using Buildeezy.</p>
          `;

          sendSimpleMail({ to: contractor.email, subject: `Milestone payment ${status}`, html }).catch(err => {
            console.error('[MilestoneService] Failed to send payment notification to contractor:', err);
          });
        }
      } catch (err) {
        console.error('[MilestoneService] Error attempting to notify users about payment:', err);
      }
      // Return success based on actual payment status, not just API success
      const isPaymentSuccessful = milestone.paymentStatus === "paid";
      
      return {
        success: isPaymentSuccessful,
        message: isPaymentSuccessful 
          ? "Milestone payment confirmed successfully" 
          : `Payment is ${milestone.paymentStatus}`,
        milestone: milestone,
        paymentStatus: milestone.paymentStatus,
      };
    } catch (error) {
      console.error("Payment confirmation error:", error);

      if (
        (milestone.paymentMethodProvider === "startbutton" ||
          milestone.paymentMethodProvider === "paystack") &&
        (error.message.includes("Transaction reference not found") ||
          error.message.includes("Payment not found"))
      ) {
        milestone.paymentStatus = "pending";
        milestone.paymentDetails = {
          error: "Payment still processing",
          message: `${milestone.paymentMethodProvider} payments can take time to process`,
        };

        await entityManager.save(Milestone, milestone);

        return {
          success: false,
          message:
            "Payment is still being processed. Please try again in a few minutes.",
          milestone: milestone,
          paymentStatus: "pending",
        };
      }

      throw error;
    }
  }

  static calculateMilestoneFee(totalAmount: number) {
    // Milestone Fee = milestone cost x 1.5%
    // milestone cost + milestone fee + (milestone cost x 2,9% + $0.3)
    const fees = totalAmount * 0.015;
    const servicesFees = totalAmount * 0.029 + 0.3;
    const total = totalAmount + fees + servicesFees;
    return {
      fees,
      servicesFees,
      total,
      totalAmount,
    };
  }

  // Get available payment methods for user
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
        recommended: !!startButtonSupportInfo?.supported,
      },
      paystack: {
        available: ["NGN", "GHS", "ZAR", "KES"].includes(currency),
        currency: currency,
        name: `Paystack Payment (${currency})`,
      },
      userInfo: {
        country: countryInfo.country?.name,
        currency: currency,
        phoneCode: countryInfo.phoneCode,
      },
    };
  }

  // Existing payout method remains the same
  static async processPayoutToServiceProvider(
    entityManager: EntityManager,
    milestoneId: string,
    serviceProviderId: number
  ) {
    const milestone = await this.findMilestone(entityManager, milestoneId);
    const serviceProvider = await entityManager.getRepository(User).findOne({
      where: { id: serviceProviderId },
    });

    if (!serviceProvider) {
      throw new Error("Service provider not found");
    }

    if (milestone.paymentMethodProvider === "stripe") {
      if (!serviceProvider.stripeAccountId) {
        throw new Error("Service provider doesn't have a Stripe account");
      }

      const payoutAmount = parseFloat(milestone.amount);
      const payout = await StripeService.createPayout(
        serviceProvider.stripeAccountId,
        payoutAmount,
        milestone.currency || "usd"
      );

      return {
        success: true,
        message: "Payout initiated successfully",
        payout,
      };
    } else if (
      milestone.paymentMethodProvider === "paystack" ||
      milestone.paymentMethodProvider === "startbutton"
    ) {
      if (!serviceProvider.paystackRecipientCode) {
        throw new Error("Service provider doesn't have payout details");
      }

      const payoutAmount = parseFloat(milestone.amount) * 100;
      const transfer = await PaystackService.initiateTransfer({
        source: "balance",
        amount: payoutAmount,
        recipient: serviceProvider.paystackRecipientCode,
        reason: `Milestone payout for job ${milestone.jobId}`,
        currency: milestone.currency?.toUpperCase() || "USD",
        metadata: {
          milestoneId: milestone.id,
          jobId: milestone.jobId,
          serviceProviderId: serviceProviderId,
        },
      });

      return {
        success: true,
        message: "Payout initiated successfully",
        transfer,
      };
    }

    throw new Error("Unsupported payment method for payout");
  }
}
