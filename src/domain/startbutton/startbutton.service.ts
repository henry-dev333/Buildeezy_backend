// domain/startbutton/startbutton.service.ts - UPDATED VERSION WITH FIXES
import axios from "axios";
import {
  StartButtonInitializeDto,
  StartButtonPaymentResponse,
  StartButtonVerifyResponse,
  StartButtonWebhookDto,
  STARTBUTTON_SUPPORTED_CURRENCIES,
} from "./dto/startbutton.dto";
import { config } from "../token/key";

export class StartButtonService {
  private static readonly baseUrl = "https://api-dev.startbutton.tech";

  // ✅ UPDATED - Separate methods for different API keys
  private static getPublicHeaders() {
    return {
      Authorization: `Bearer ${config.startButtonPublicKey}`, // Use PUBLIC key for initialization
      "Content-Type": "application/json",
    };
  }

  private static getSecretHeaders() {
    return {
      Authorization: `Bearer ${config.startButtonSecretKey}`, // Use SECRET key for other operations
      "Content-Type": "application/json",
    };
  }

  // ✅ UPDATED - Use PUBLIC key for payment initialization only
  static async initializePayment(
    paymentDto: StartButtonInitializeDto
  ): Promise<StartButtonPaymentResponse> {
    const url = `${this.baseUrl}/transaction/initialize`;

    const payload = {
      amount: Math.round(paymentDto.amount),
      currency: paymentDto.currency,
      email: paymentDto.email,
      reference: paymentDto.reference,
      metadata: paymentDto.metadata,
      redirectUrl: paymentDto.redirectUrl,
      webhookUrl: paymentDto.webhookUrl,
      paymentMethods: paymentDto.paymentMethods,
    };

    try {
      const response = await axios.post(url, payload, {
        headers: this.getPublicHeaders(), // ✅ Use PUBLIC key
      });

      console.log("StartButton Initialize Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error initializing StartButton payment:", err);
      const errorMessage = err.response?.data?.message || err.message;
      throw new Error(`Failed to initialize payment: ${errorMessage}`);
    }
  }

  // ✅ UPDATED - Use SECRET key for verification
  static async verifyPayment(
    reference: string
  ): Promise<StartButtonVerifyResponse> {
    const url = `${this.baseUrl}/transaction/status/${reference}`;

    try {
      console.log(`Attempting to verify payment with reference: ${reference}`);

      const response = await axios.get(url, {
        headers: this.getSecretHeaders(), // ✅ Use SECRET key
      });

      console.log("StartButton Verify Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error verifying StartButton payment:", err);

      if (err.response?.status === 404) {
        throw new Error("Transaction not found");
      }

      if (err.response?.status === 400) {
        const errorData = err.response.data;
        throw new Error(errorData.message || "Invalid transaction reference");
      }

      throw new Error(`Failed to verify payment: ${err.message}`);
    }
  }

  // ✅ UPDATED - Use SECRET key for transaction status
  static async getTransactionStatus(reference: string) {
    const url = `${this.baseUrl}/transaction/status/${reference}`;

    try {
      const response = await axios.get(url, {
        headers: this.getSecretHeaders(), // ✅ Use SECRET key
      });

      console.log("StartButton Status Response:", response.data);

      // ✅ FIXED - Handle the actual response structure with transaction inside data
      if (
        response.data.success &&
        response.data.data &&
        response.data.data.transaction
      ) {
        return response.data.data.transaction;
      } else {
        throw new Error("Transaction data not found in response");
      }
    } catch (err) {
      console.error("Error getting transaction status:", err);
      throw new Error(`Failed to get transaction status: ${err.message}`);
    }
  }

  // Currency support methods - No changes needed
  static getSupportedCurrencies() {
    return STARTBUTTON_SUPPORTED_CURRENCIES;
  }

  static isCurrencySupported(currency: string): boolean {
    return !!STARTBUTTON_SUPPORTED_CURRENCIES[currency]?.supported;
  }

  static getPaymentMethodsForCurrency(currency: string): string[] {
    return STARTBUTTON_SUPPORTED_CURRENCIES[currency]?.providers || [];
  }

  // Webhook handling - No key changes needed (webhook validation doesn't use API keys)
  static async handleWebhook(
    reqBody: any,
    startButtonSignature: string,
    entityManager: any
  ) {
    // TODO: Implement signature verification using HMAC SHA512
    // const crypto = require('crypto');
    // const secret = config.startButtonSecretKey;
    // const hash = crypto.createHmac('sha512', secret).update(JSON.stringify(reqBody)).digest('hex');
    // if (hash !== startButtonSignature) {
    //   throw new Error('Invalid webhook signature');
    // }

    const event = reqBody.event;
    const data = reqBody.data;

    console.log("StartButton Webhook Event:", event, "Data:", data);

    switch (event) {
      case "collection.verified":
        await this.handleCollectionVerified(data, entityManager);
        break;
      case "collection.completed":
        await this.handleCollectionCompleted(data, entityManager);
        break;
      default:
        console.log(`Unhandled StartButton event type: ${event}`);
    }

    return { received: true };
  }

  private static async updatePaymentByReference(
    reference: string,
    status: string,
    paymentData: any,
    entityManager: any
  ) {
    // Extract the type and ID from reference (e.g., "milestone_sb_123_timestamp")
    const referenceParts = reference.split("_");

    if (referenceParts[0] === "milestone" && referenceParts[1] === "sb") {
      const milestoneId = referenceParts[2];
      await this.updateMilestonePaymentStatus(
        milestoneId,
        status,
        paymentData,
        entityManager
      );
    } else if (referenceParts[0] === "webinar" && referenceParts[1] === "sb") {
      const webinarId = referenceParts[2];
      await this.updateWebinarPaymentStatus(
        webinarId,
        status,
        paymentData,
        entityManager
      );
    } else if (referenceParts[0] === "ad" && referenceParts[1] === "sb") {
      const adId = referenceParts[2];
      await this.updateAdPaymentStatus(
        adId,
        status,
        paymentData,
        entityManager
      );
    } else {
      console.warn("Unknown reference format:", reference);
    }
  }

  // Handle collection.verified webhook
  private static async handleCollectionVerified(data: any, entityManager: any) {
    try {
      const transaction = data.transaction;
      const { userTransactionReference, amount, status, currency } =
        transaction;

      console.log("Processing verified StartButton payment:", {
        reference: userTransactionReference,
        amount: amount / 100, // Convert from fractional units
        status,
        currency,
      });

      // Update payment status based on userTransactionReference (your milestone reference)
      if (userTransactionReference) {
        await this.updatePaymentByReference(
          userTransactionReference,
          "verified",
          transaction,
          entityManager
        );
      }
    } catch (err) {
      console.error("Error processing verified StartButton payment:", err);
    }
  }

  // Handle collection.completed webhook
  private static async handleCollectionCompleted(
    data: any,
    entityManager: any
  ) {
    try {
      const transaction = data.transaction;
      const { userTransactionReference, amount, status, currency } =
        transaction;

      console.log("Processing completed StartButton payment:", {
        reference: userTransactionReference,
        amount: amount / 100, // Convert from fractional units
        status,
        currency,
      });

      // Update payment status based on userTransactionReference (your milestone reference)
      if (userTransactionReference) {
        await this.updatePaymentByReference(
          userTransactionReference,
          "paid",
          transaction,
          entityManager
        );
      }
    } catch (err) {
      console.error("Error processing completed StartButton payment:", err);
    }
  }

  private static async handleSuccessfulPayment(data: any, entityManager: any) {
    try {
      const { reference, amount, metadata } = data;

      console.log("Processing successful StartButton payment:", {
        reference,
        amount: amount / 100, // Convert from cents
        metadata,
      });

      // Update payment status based on metadata
      if (metadata?.milestoneId) {
        await this.updateMilestonePaymentStatus(
          metadata.milestoneId,
          "paid",
          data,
          entityManager
        );
      } else if (metadata?.webinarId) {
        await this.updateWebinarPaymentStatus(
          metadata.webinarId,
          "paid",
          data,
          entityManager
        );
      } else if (metadata?.adId) {
        await this.updateAdPaymentStatus(
          metadata.adId,
          "paid",
          data,
          entityManager
        );
      }
    } catch (err) {
      console.error("Error processing successful StartButton payment:", err);
    }
  }

  private static async handleFailedPayment(data: any, entityManager: any) {
    try {
      const { reference, metadata } = data;

      console.log("Processing failed StartButton payment:", {
        reference,
        metadata,
      });

      // Update payment status to failed
      if (metadata?.milestoneId) {
        await this.updateMilestonePaymentStatus(
          metadata.milestoneId,
          "failed",
          data,
          entityManager
        );
      } else if (metadata?.webinarId) {
        await this.updateWebinarPaymentStatus(
          metadata.webinarId,
          "failed",
          data,
          entityManager
        );
      } else if (metadata?.adId) {
        await this.updateAdPaymentStatus(
          metadata.adId,
          "failed",
          data,
          entityManager
        );
      }
    } catch (err) {
      console.error("Error processing failed StartButton payment:", err);
    }
  }

  private static async handlePendingPayment(data: any, entityManager: any) {
    try {
      const { reference, metadata } = data;

      console.log("Processing pending StartButton payment:", {
        reference,
        metadata,
      });

      // Update payment status to pending
      if (metadata?.milestoneId) {
        await this.updateMilestonePaymentStatus(
          metadata.milestoneId,
          "pending",
          data,
          entityManager
        );
      } else if (metadata?.webinarId) {
        await this.updateWebinarPaymentStatus(
          metadata.webinarId,
          "pending",
          data,
          entityManager
        );
      } else if (metadata?.adId) {
        await this.updateAdPaymentStatus(
          metadata.adId,
          "pending",
          data,
          entityManager
        );
      }
    } catch (err) {
      console.error("Error processing pending StartButton payment:", err);
    }
  }

  private static async updateMilestonePaymentStatus(
    milestoneId: string,
    status: string,
    paymentData: any,
    entityManager: any
  ) {
    const {
      Milestone,
      MILESTONE_STATE,
    } = require("../../database/entity/Milestone");

    const milestone = await entityManager.findOne(Milestone, {
      where: { id: milestoneId },
    });

    if (milestone) {
      milestone.paymentStatus = status;
      milestone.paymentDetails = paymentData;

      if (status === "paid") {
        // Set milestone to completed/active state - NOT back to ACTIVE
        milestone.state = MILESTONE_STATE.COMPLETED; // or whatever your completed state is
      } else if (status === "verified") {
        // Payment is verified but may not be fully completed yet
        milestone.state = MILESTONE_STATE.PAYMENT_VERIFIED; // if you have this state
      } else if (status === "failed") {
        milestone.state = MILESTONE_STATE.PAYMENT_FAILED; // if you have this state
      }

      console.log(
        `Updated milestone ${milestoneId} to state: ${milestone.state}, paymentStatus: ${milestone.paymentStatus}`
      );

      await entityManager.save(Milestone, milestone);
    } else {
      console.error(`Milestone ${milestoneId} not found for payment update`);
    }
  }

  private static async updateWebinarPaymentStatus(
    webinarId: string,
    status: string,
    paymentData: any,
    entityManager: any
  ) {
    const { Webinar } = require("../../database/entity/Webinar");

    const webinar = await entityManager.findOne(Webinar, {
      where: { id: webinarId },
    });

    if (webinar) {
      webinar.paymentStatus = status;
      webinar.paymentData = paymentData;
      if (status === "paid") {
        webinar.status = "scheduled";
      }
      await entityManager.save(Webinar, webinar);
    }
  }

  private static async updateAdPaymentStatus(
    adId: string,
    status: string,
    paymentData: any,
    entityManager: any
  ) {
    const { Advertisement } = require("../../database/entity/Advertisement");

    const ad = await entityManager.findOne(Advertisement, {
      where: { id: adId },
    });

    if (ad) {
      ad.paymentStatus = status;
      ad.paymentData = paymentData;
      if (status === "paid") {
        ad.state = "ACTIVE";
      }
      await entityManager.save(Advertisement, ad);
    }
  }

  // ✅ FIXED - Updated to handle the correct response structure
  static async getTransactionDetails(reference: string) {
    try {
      const response = await this.verifyPayment(reference); // This already uses SECRET key

      if (response.success && response.data && response.data.transaction) {
        const transaction = response.data.transaction;

        return {
          success: true,
          status: transaction.status,
          amount: transaction.amount / 100, // Convert from fractional units to main units
          currency: transaction.currency,
          reference: transaction.userTransactionReference,
          transactionReference: transaction.transactionReference,
          metadata: transaction.metadata,
          raw_data: response.data,
          paymentCode: transaction.paymentCode,
          narration: transaction.narration,
          createdAt: transaction.createdAt,
          updatedAt: transaction.updatedAt,
        };
      } else {
        return {
          success: false,
          message: response.message || "Transaction not found",
          error_type: "transaction_not_found",
        };
      }
    } catch (err) {
      console.error("Error getting StartButton transaction details:", err);

      return {
        success: false,
        message: err.message,
        error_type: "network_error",
      };
    }
  }
}
