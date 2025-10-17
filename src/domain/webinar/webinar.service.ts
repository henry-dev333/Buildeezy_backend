import { EntityManager, MoreThan, MoreThanOrEqual } from "typeorm";
import { Webinar } from "../../database/entity/Webinar";
import StreamService from "../stream/stream.service";
import { CreateWebinarDto } from "./dto/webinar.dto";
import { start } from "repl";
import StripeService from "../stripe/stripe.service";
import { PaystackService } from "../paystack/paystack.service";
import { buildContentUrl } from "../../routes/resources/urls";
import { kill } from "process";
import { User } from "../../database/entity/User";
import { sendSimpleMail, SUBJECTS, TEMPLATES } from "../../services/mail";
import { Country } from "../../database/entity/Country";

class WebinarService {
  // Mobile money support mapping (copied from AdsService)
  private static readonly MOBILE_MONEY_SUPPORT = {
    GHS: {
      name: "Ghana Cedi",
      symbol: "₵",
      providers: ["mtn", "vodafone", "airteltigo"],
      supported: true,
    },
    KES: {
      name: "Kenyan Shilling",
      symbol: "KSh",
      providers: ["mpesa", "airtel"],
      supported: true,
    },
    UGX: {
      name: "Ugandan Shilling",
      symbol: "USh",
      providers: ["mtn", "airtel"],
      supported: true,
    },
    NGN: {
      name: "Nigerian Naira",
      symbol: "₦",
      providers: ["bank_transfer"],
      supported: false,
    },
    USD: {
      name: "US Dollar",
      symbol: "$",
      providers: [],
      supported: false,
    },
  };

  static async create(
    data: CreateWebinarDto,
    userId: number,
    entityManager: EntityManager
  ) {
    try {
      const streamData = await StreamService.createLiveStreamChannel(
        new Date(data.startDate),
        userId.toString(),
        data.title
      );

      if (!streamData) {
        throw new Error("Failed to create stream data");
      }
      const webinarPayload = entityManager.create(Webinar, {
        title: data.title,
        type: data.type,
        description: data.description,
        startDate: new Date(data.startDate),
        timeZone: data.timeZone,
        callId: streamData.streamRoom.call.id,
        chatId: streamData.chatRoom.id as string,
        streamData: streamData.streamRoom,
        streamChatData: streamData.chatRoom,
        userId,
        status: "pending",
        totalParticipants: data.totalParticipants,
        totalDurationInMinutes: data.totalDurationInMinutes,
        totalFees: data.totalFees,
        totalServicesFees: data.totalServicesFees,
        audienceTypes: data.audienceTypes,
        professions: data.professions,
        assets: data.assets,
        businessName: data.businessName,
        brandLogo: data.brandLogo,
        adDurationInDays: data.adDurationInDays,
        banner: data.banner,
        theme: data.theme,
        fontStyle: data.fontStyle,
        agenda: data.agenda,
        faqs: data.faqs,
        callToAction: data.callToAction,
        callToActionUrl: data.callToActionUrl,
      });

      const webinar = await entityManager.save(Webinar, webinarPayload);

      return this.construcWebinarResponse(webinar);
    } catch (err) {
      console.error("Error creating webinar:", err);
      throw new Error("Failed to create webinar: " + err.message);
    }
  }

  static async update(
    id: string,
    updates: Partial<Webinar>,
    entityManager: EntityManager
  ) {
    try {
      const existing = await entityManager.findOne(Webinar, { where: { id } });

      if (!existing) {
        throw new Error("Webinar not found");
      }

      const updated = entityManager.merge(Webinar, existing, updates);
      await entityManager.save(Webinar, updated);
      return this.getById(id, entityManager);
    } catch (err) {
      console.error("Error updating webinar:", err);
      throw new Error("Failed to update webinar: " + err.message);
    }
  }

  static async getAllUpcoming(
    entityManager: EntityManager,
    page = 1,
    limit = 10,
    userId
  ) {
    try {
      const now = new Date();
      const skip = (page - 1) * limit;

      const [webinars, totalRecords] = await entityManager.findAndCount(
        Webinar,
        {
          where: { startDate: MoreThanOrEqual(now), userId },
          select: {
            id: true,
            type: true,
            title: true,
            description: true,
            startDate: true,
            callId: true,
            chatId: true,
            userId: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            audienceTypes: true,
            professions: true,
            assets: true,
            businessName: true,
            brandLogo: true,
            adDurationInDays: true,
            banner: true,
            theme: true,
            fontStyle: true,
            agenda: true,
            faqs: true,
            callToAction: true,
          },
          order: { startDate: "ASC" },
          skip,
          take: limit,
        }
      );

      const totalPages = Math.ceil(totalRecords / limit);
      const webinarsConstructed =
        (webinars?.length ?? 0) > 0
          ? webinars.map((webinar) => {
            return this.construcWebinarResponse(webinar);
          })
          : [];

      return { webinars: webinarsConstructed, totalRecords, totalPages };
    } catch (err) {
      console.error("Error fetching upcoming webinars:", err);
      throw new Error("Failed to fetch upcoming webinars: " + err.message);
    }
  }

  static async getById(id: string, entityManager: EntityManager) {
    try {
      const webinar = await entityManager
        .createQueryBuilder(Webinar, "webinar")
        .leftJoin("webinar.registeredUsers", "user")
        .addSelect([
          "user.id",
          "user.firstName",
          "user.lastName",
          "user.avatar",
        ])
        .where("webinar.id = :id", { id })
        .getOne();

      if (!webinar) {
        throw new Error("Webinar not found");
      }

      return this.construcWebinarResponse(webinar);
    } catch (err) {
      console.error("Error fetching webinar:", err);
      throw new Error("Failed to fetch webinar: " + err.message);
    }
  }

  // Helper methods for currency conversion (copied from AdsService)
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
        GHS: 6.1,
        KES: 129.5,
        UGX: 3700,
        NGN: 460,
        ZAR: 18.5,
        INR: 85.12,
        EUR: 0.85,
        GBP: 0.73,
      };
    }
  }

  static async getUserCountryInfo(
    entityManager: EntityManager,
    userId: number
  ): Promise<{ country: any; currency: string; phoneCode: string }> {
    try {
      const user = await entityManager.getRepository(User).findOne({
        where: { id: userId },
        select: ["id", "phoneNumber", "country"],
      });

      if (user?.country && typeof user.country === "object") {
        const countryObj = user.country as any;

        if (countryObj.currency && countryObj.phoneCode) {
          return {
            country: countryObj,
            currency: countryObj.currency,
            phoneCode: countryObj.phoneCode,
          };
        }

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

  static async findCountryByNameOrCode(
    entityManager: EntityManager,
    nameOrCode: string
  ): Promise<Country | null> {
    try {
      const countryRepo = entityManager.getRepository(Country);

      let country = await countryRepo.findOne({
        where: { name: nameOrCode },
      });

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

  // Updated requestPayment method with Paystack support
  static async requestPayment(
    entityManager: EntityManager,
    webinarId: string,
    paymentMethodProvider: string,
    userId: number,
    userCurrency?: string // Add optional currency parameter
  ) {
    const webinarRepo = entityManager.getRepository(Webinar);
    const webinar = await webinarRepo.findOne({ where: { id: webinarId } });

    if (!webinar) {
      throw new Error("Webinar not found");
    }

    const user = await entityManager.getRepository(User).findOne({
      where: { id: userId },
      select: ["email", "phoneNumber"],
    });

    const userEmail = user?.email;
    const userPhone = user?.phoneNumber;

    // Get user's country and currency info
    const countryInfo = await this.getUserCountryInfo(entityManager, userId);
    const targetCurrency = userCurrency || countryInfo.currency;

    // Calculate fees
    const { fees, servicesFees } = this.calculateWebinarFee(
      webinar.totalParticipants,
      webinar.totalDurationInMinutes
    );

    const totalUSD = fees + servicesFees;

    if (paymentMethodProvider === "stripe") {
      webinar.paymentMethodProvider = paymentMethodProvider;

      const stripeCheckout = await StripeService.createCheckoutLink({
        amount: fees,
        serviceCharge: servicesFees,
        currency: "usd",
        successUrl: `${process.env.FRONTEND_URL}/webinar/${webinarId}/success`,
        cancelUrl: `${process.env.FRONTEND_URL}/add-webinar`,

        metadata: {
          webinarId: webinar.id,
          paymentMethodProvider: webinar.paymentMethodProvider,
        },
        email: userEmail,
      });

      webinar.paymentDetailRequest = stripeCheckout;
      webinar.totalFees = fees;
      webinar.totalServicesFees = servicesFees;
      webinar.paymentId = stripeCheckout.id;
      webinar.paymentStatus = "pending";
      webinar.paymentCurrency = "USD";
    } else if (paymentMethodProvider === "paystack") {
      const conversion = await this.convertCurrency(totalUSD, targetCurrency);
      const reference = `webinar_${webinarId}_${Date.now()}`;

      const paystackPayment = await PaystackService.initializePayment({
        email: userEmail,
        amount: Math.round(conversion.amount * 100),
        currency: conversion.currency,
        reference: reference,
        callback_url: `${process.env.FRONTEND_URL}/webinar/${webinarId}/success`,
        metadata: {
          webinarId: webinar.id,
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

      webinar.paymentDetailRequest = paystackPayment.data;
      webinar.totalFees = fees;
      webinar.totalServicesFees = servicesFees;
      webinar.localCurrencyAmount = conversion.amount;
      webinar.exchangeRate = conversion.rate;
      webinar.paymentCurrency = conversion.currency;
      webinar.paymentId = reference;
      webinar.paymentMethodProvider = paymentMethodProvider;
      webinar.paymentStatus = "pending";
    } else if (paymentMethodProvider === "paystack_mobile_money") {
      if (!userPhone) {
        throw new Error("Phone number is required for mobile money payments");
      }

      const finalCurrency = userCurrency || countryInfo.currency;

      // Validate mobile money support
      if (!this.MOBILE_MONEY_SUPPORT[finalCurrency]?.supported) {
        const supportedCurrencies = Object.keys(
          this.MOBILE_MONEY_SUPPORT
        ).filter((curr) => this.MOBILE_MONEY_SUPPORT[curr].supported);
        throw new Error(
          `Mobile money not supported for ${finalCurrency}. ` +
          `Supported currencies: ${supportedCurrencies.join(", ")}`
        );
      }

      const conversion = await this.convertCurrency(totalUSD, finalCurrency);
      const reference = `webinar_mm_${webinarId}_${Date.now()}`;

      const paystackMobileMoneyPayment =
        await PaystackService.createMobileMoneyPayment({
          email: userEmail,
          amount: Math.round(conversion.amount * 100),
          currency: conversion.currency,
          reference: reference,
          callback_url: `${process.env.FRONTEND_URL}/webinar/${webinarId}/success`,
          metadata: {
            webinarId: webinar.id,
            paymentMethodProvider: paymentMethodProvider,
            userId: userId,
            originalUSDAmount: totalUSD,
            exchangeRate: conversion.rate,
            conversionTimestamp: new Date().toISOString(),
          },
          mobile_money: {
            phone: userPhone,
            provider: "mtn",
          },
        });

      webinar.paymentDetailRequest = paystackMobileMoneyPayment.data;
      webinar.totalFees = fees;
      webinar.totalServicesFees = servicesFees;
      webinar.localCurrencyAmount = conversion.amount;
      webinar.exchangeRate = conversion.rate;
      webinar.paymentCurrency = conversion.currency;
      webinar.paymentId =
        paystackMobileMoneyPayment.data?.reference || reference;
      webinar.paymentMethodProvider = paymentMethodProvider;
      webinar.paymentStatus = "pending";
    } else {
      throw new Error(
        `Unsupported payment method provider: ${paymentMethodProvider}`
      );
    }

    await entityManager.save(Webinar, webinar);

    return {
      success: true,
      message: "Webinar payment request created successfully",
      paymentDetailRequest: webinar.paymentDetailRequest,
      paymentMethodProvider: webinar.paymentMethodProvider,
      webinar,
      currencyInfo: webinar.paymentCurrency
        ? {
          originalUSD: totalUSD,
          localAmount: webinar.localCurrencyAmount || totalUSD,
          currency: webinar.paymentCurrency,
          exchangeRate: webinar.exchangeRate || 1,
          countryDetected: countryInfo.country?.name,
          supportsMobileMoney:
            this.MOBILE_MONEY_SUPPORT[webinar.paymentCurrency]?.supported ||
            false,
        }
        : undefined,
    };
  }

  // Updated confirmPayment method with Paystack support
  static async confirmPayment(entityManager: EntityManager, webinarId: string) {
    const webinarRepo = entityManager.getRepository(Webinar);
    const webinar = await webinarRepo.findOne({ where: { id: webinarId } });

    if (!webinar) {
      throw new Error("Webinar not found");
    }

    if (!webinar.paymentId) {
      throw new Error("No payment ID found for this webinar");
    }

    try {
      if (webinar.paymentMethodProvider === "stripe") {
        const session = await StripeService.handleCheckoutSession(
          webinar.paymentId
        );
        if (!session) {
          throw new Error("Session not found");
        }

        webinar.paymentStatus = session.paymentStatus;
        webinar.paymentData = session;
      } else if (
        webinar.paymentMethodProvider === "paystack" ||
        webinar.paymentMethodProvider === "paystack_mobile_money"
      ) {
        console.log(
          `Verifying webinar payment with reference: ${webinar.paymentId}`
        );

        const verification = await PaystackService.verifyPayment(
          webinar.paymentId
        );

        if (verification.status && verification.data) {
          const verificationData = verification.data;
          webinar.paymentStatus =
            verificationData.status === "success" ? "paid" : "unpaid";
          webinar.paymentData = verificationData;

          console.log(
            `Webinar payment verification result: ${verificationData.status}`
          );
        } else {
          if (webinar.paymentMethodProvider === "paystack_mobile_money") {
            console.log(
              "Mobile money webinar payment verification failed, might still be pending"
            );
            webinar.paymentStatus = "pending";
            webinar.paymentData = {
              error: "Payment still pending or not found",
            };
          } else {
            throw new Error("Payment verification failed");
          }
        }
      }

      if (webinar.paymentStatus === "paid") {
        webinar.status = "scheduled";
      }

      await entityManager.save(Webinar, webinar);

      // Notify the webinar owner/user about payment result (best-effort)
      try {
        const owner = await entityManager.getRepository(User).findOne({ where: { id: webinar.userId }, select: ["id", "email", "firstName", "lastName"] });
        if (owner && owner.email) {
          const userName = `${owner.firstName || ''} ${owner.lastName || ''}`.trim() || 'User'
          const status = webinar.paymentStatus || 'unknown'
          const subject = `${SUBJECTS.SETTINGS_UPDATE}`
          const html = `
            <p>Hi ${userName},</p>
            <p>Your payment for the webinar titled <strong>${webinar.title}</strong> has a status of <strong>${status}</strong>.</p>
            <p>Message: ${webinar.paymentData?.message || webinar.paymentData?.gateway_response || ''}</p>
            <p>Thank you for using Buildeezy.</p>
          `

          // Use a lightweight send so we don't block errors from propagating to the client
          sendSimpleMail({ to: owner.email, subject: `Webinar payment ${status}`, html }).catch(err => {
            console.error('[WebinarService] Failed to send payment notification email:', err)
          })
        }
      } catch (err) {
        console.error('[WebinarService] Error attempting to notify owner about payment:', err)
      }
      return {
        success: true,
        message: "Webinar payment confirmed successfully",
        webinar,
        paymentStatus: webinar.paymentStatus,
      };
    } catch (error) {
      console.error("Webinar payment confirmation error:", error);

      if (
        webinar.paymentMethodProvider === "paystack_mobile_money" &&
        error.message.includes("Transaction reference not found")
      ) {
        webinar.paymentStatus = "pending";
        webinar.paymentData = {
          error: "Payment still processing",
          message: "Mobile money payments can take time to process",
        };

        await entityManager.save(Webinar, webinar);

        return {
          success: false,
          message:
            "Payment is still being processed. Please try again in a few minutes.",
          webinar,
          paymentStatus: "pending",
        };
      }

      throw error;
    }
  }

  // New method: Check payment status
  static async checkPaymentStatus(
    entityManager: EntityManager,
    webinarId: string
  ) {
    const webinarRepo = entityManager.getRepository(Webinar);
    const webinar = await webinarRepo.findOne({ where: { id: webinarId } });

    if (!webinar) {
      throw new Error("Webinar not found");
    }

    if (!webinar.paymentId) {
      return {
        success: false,
        message: "No payment initiated for this webinar",
        paymentStatus: "not_initiated",
      };
    }

    try {
      if (
        webinar.paymentMethodProvider === "paystack" ||
        webinar.paymentMethodProvider === "paystack_mobile_money"
      ) {
        const verification = await PaystackService.verifyPayment(
          webinar.paymentId
        );

        if (verification.status && verification.data) {
          return {
            success: true,
            paymentStatus: verification.data.status,
            paymentData: verification.data,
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

  // New method: Get available payment methods
  static async getAvailablePaymentMethods(
    entityManager: EntityManager,
    userId: number
  ) {
    const countryInfo = await this.getUserCountryInfo(entityManager, userId);
    const currency = countryInfo.currency;
    const mobileMoneySupportInfo = this.MOBILE_MONEY_SUPPORT[currency];

    return {
      stripe: {
        available: true,
        currency: "USD",
        name: "Credit/Debit Card (Stripe)",
      },
      paystack: {
        available: !!mobileMoneySupportInfo,
        currency: currency,
        name: `Card/Bank Transfer (${currency})`,
      },
      paystack_mobile_money: {
        available: mobileMoneySupportInfo?.supported || false,
        currency: currency,
        name: `Mobile Money (${currency})`,
        providers: mobileMoneySupportInfo?.providers || [],
      },
      userInfo: {
        country: countryInfo.country?.name,
        currency: currency,
        phoneCode: countryInfo.phoneCode,
      },
    };
  }

  // New method: Preview payment amounts
  static async previewPaymentAmounts(
    entityManager: EntityManager,
    userId: number,
    totalParticipants: number,
    totalDurationInMinutes: number
  ) {
    const { fees, servicesFees } = this.calculateWebinarFee(
      totalParticipants,
      totalDurationInMinutes
    );

    const totalUSD = fees + servicesFees;
    const countryInfo = await this.getUserCountryInfo(entityManager, userId);
    const userCurrency = countryInfo.currency;

    const conversion = await this.convertCurrency(totalUSD, userCurrency);
    const mobileMoneySupportInfo = this.MOBILE_MONEY_SUPPORT[userCurrency];

    return {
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
        symbol: mobileMoneySupportInfo?.symbol || conversion.currency,
        rate: conversion.rate,
      },
      country: countryInfo.country?.name,
      supportsMobileMoney: mobileMoneySupportInfo?.supported || false,
      mobileMoneyProviders: mobileMoneySupportInfo?.providers || [],
    };
  }

  static calculateWebinarFee(
    totalParticipants: number,
    totalDurationInMinutes: number
  ) {
    if (!totalParticipants || !totalDurationInMinutes) {
      throw new Error("Missing required parameters");
    }
    const fees = (totalParticipants * totalDurationInMinutes * 2.5) / 1000;
    const servicesFees = fees * 0.029 + 0.3;
    return {
      fees,
      servicesFees,
      totalDurationInMinutes,
      totalParticipants,
    };
  }

  private static constructAssetsUrl(assets: string[]): string[] {
    console.log("assets", assets);
    if (!assets || assets.length === 0) {
      return [];
    }
    return assets.map((asset) => {
      return buildContentUrl({ key: asset });
    });
  }

  private static construcWebinarResponse(webinar: Webinar) {
    return {
      ...webinar,
      assets:
        webinar.assets && webinar.assets.length > 0
          ? this.constructAssetsUrl(webinar.assets)
          : [],
      brandLogo: webinar.brandLogo
        ? buildContentUrl({ key: webinar.brandLogo })
        : null,
      banner: webinar.banner
        ? buildContentUrl({ key: webinar.banner })
        : null,
      startDate: webinar.startDate?.toISOString?.() || null,
      createdAt: webinar.createdAt?.toISOString?.() || null,
      updatedAt: webinar.updatedAt?.toISOString?.() || null
    };
  }

  static async registerUser(
    entityManager: EntityManager,
    userId: number,
    webinarId: string
  ): Promise<{
    status: string;
    callId?: string;
    startDate?: string;
    timeZone?: string;
  }> {
    const user = await entityManager.findOne(User, {
      where: { id: userId },
      relations: ["registeredWebinars"],
    });
    if (!user) throw new Error("User not found");

    const webinar = await entityManager.findOne(Webinar, {
      where: { id: webinarId },
      relations: ["registeredUsers"],
    });
    if (!webinar) throw new Error("Webinar not found");

    const isRegistered = user.registeredWebinars.some(
      (w) => w.id === webinarId
    );
    if (isRegistered) return { status: "already_registered" };

    user.registeredWebinars.push(webinar);

    await entityManager.save(user);
    return {
      status: "registered",
      callId: webinar.callId,
      startDate: webinar.startDate.toISOString(),
      timeZone: webinar.timeZone,
    };
  }
}

export default WebinarService;
