import axios from "axios";
import {
  PaystackInitializeDto,
  PaystackTransferDto,
  PaystackSubaccountDto,
  PaystackVerifyDto,
  PaystackWebhookDto,
} from "./dto/paystack.dto";
import { config } from "../token/key";

export class PaystackService {
  private static readonly baseUrl = "https://api.paystack.co";

  private static getHeaders() {
    return {
      Authorization: `Bearer ${config.paystackSecretKey}`,
      "Content-Type": "application/json",
    };
  }

  // Initialize payment transaction
  static async initializePayment(paystackDto: PaystackInitializeDto) {
    const url = `${this.baseUrl}/transaction/initialize`;

    // Ensure amount is an integer (convert to kobo/pesewas)
    const payload = {
      ...paystackDto,
      amount: Math.round(paystackDto.amount), // Ensure integer, should already be in kobo
    };

    try {
      const response = await axios.post(url, payload, {
        headers: this.getHeaders(),
      });
      console.log("Paystack Initialize Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error initializing Paystack payment:", err);
      throw new Error(`Failed to initialize payment: ${err.message}`);
    }
  }

  // Verify payment transaction
  static async verifyPayment(reference: string) {
    const url = `${this.baseUrl}/transaction/verify/${reference}`;

    try {
      console.log(`Attempting to verify payment with reference: ${reference}`);

      const response = await axios.get(url, {
        headers: this.getHeaders(),
      });

      console.log("Paystack Verify Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error verifying Paystack payment:", err);

      // Handle specific error cases
      if (err.response?.status === 400) {
        const errorData = err.response.data;
        if (errorData.message?.includes("Transaction reference not found")) {
          // This is common for mobile money payments that are still processing
          throw new Error(
            "Transaction reference not found. Payment may still be processing."
          );
        }
      }

      throw new Error(`Failed to verify payment: ${err.message}`);
    }
  }

  // Create subaccount for marketplace functionality
  static async createSubaccount(subaccountDto: PaystackSubaccountDto) {
    const url = `${this.baseUrl}/subaccount`;

    try {
      const response = await axios.post(url, subaccountDto, {
        headers: this.getHeaders(),
      });
      console.log("Paystack Subaccount Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error creating Paystack subaccount:", err);
      throw new Error(`Failed to create subaccount: ${err.message}`);
    }
  }

  // Create transfer recipient
  static async createTransferRecipient(recipientDto: {
    type: string;
    name: string;
    account_number: string;
    bank_code: string;
    currency?: string;
  }) {
    const url = `${this.baseUrl}/transferrecipient`;

    try {
      const response = await axios.post(url, recipientDto, {
        headers: this.getHeaders(),
      });
      console.log("Paystack Transfer Recipient Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error creating transfer recipient:", err);
      throw new Error(`Failed to create transfer recipient: ${err.message}`);
    }
  }

  // Initiate transfer (payout)
  static async initiateTransfer(transferDto: PaystackTransferDto) {
    const url = `${this.baseUrl}/transfer`;

    try {
      const response = await axios.post(url, transferDto, {
        headers: this.getHeaders(),
      });
      console.log("Paystack Transfer Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error initiating Paystack transfer:", err);
      throw new Error(`Failed to initiate transfer: ${err.message}`);
    }
  }

  // Verify transfer
  static async verifyTransfer(transferCode: string) {
    const url = `${this.baseUrl}/transfer/verify/${transferCode}`;

    try {
      const response = await axios.get(url, {
        headers: this.getHeaders(),
      });
      console.log("Paystack Transfer Verify Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error verifying Paystack transfer:", err);
      throw new Error(`Failed to verify transfer: ${err.message}`);
    }
  }

  // Get banks list
  static async getBanks(country: string = "nigeria") {
    const url = `${this.baseUrl}/bank?country=${country}`;

    try {
      const response = await axios.get(url, {
        headers: this.getHeaders(),
      });
      return response.data;
    } catch (err) {
      console.error("Error fetching banks:", err);
      throw new Error(`Failed to fetch banks: ${err.message}`);
    }
  }

  // Resolve account number
  static async resolveAccountNumber(accountNumber: string, bankCode: string) {
    const url = `${this.baseUrl}/bank/resolve?account_number=${accountNumber}&bank_code=${bankCode}`;

    try {
      const response = await axios.get(url, {
        headers: this.getHeaders(),
      });
      return response.data;
    } catch (err) {
      console.error("Error resolving account number:", err);
      throw new Error(`Failed to resolve account number: ${err.message}`);
    }
  }

  // Handle webhook events
  static async handleWebhook(
    reqBody: any,
    paystackSignature: string,
    entityManager: any
  ) {
    const crypto = require("crypto");

    // Verify webhook signature
    const hash = crypto
      .createHmac("sha512", config.paystackWebhookSecret)
      .update(JSON.stringify(reqBody))
      .digest("hex");

    if (hash !== paystackSignature) {
      throw new Error("Invalid webhook signature");
    }

    const event = reqBody.event;
    const data = reqBody.data;

    console.log("Paystack Webhook Event:", event, data);

    switch (event) {
      case "charge.success":
        await this.handleSuccessfulPayment(data, entityManager);
        break;
      case "charge.failed":
        await this.handleFailedPayment(data, entityManager);
        break;
      case "transfer.success":
        await this.handleSuccessfulTransfer(data, entityManager);
        break;
      case "transfer.failed":
        await this.handleFailedTransfer(data, entityManager);
        break;
      default:
        console.log(`Unhandled event type: ${event}`);
    }

    return { received: true };
  }

  private static async handleSuccessfulPayment(data: any, entityManager: any) {
    try {
      const { reference, amount, customer, metadata } = data;

      console.log("Processing successful payment:", {
        reference,
        amount: amount / 100, // Paystack amounts are in kobo
        customer: customer.email,
        metadata,
      });

      // Update milestone, webinar, or ad payment status based on metadata
      if (metadata.milestoneId) {
        // Handle milestone payment success
        await this.updateMilestonePaymentStatus(
          metadata.milestoneId,
          "paid",
          data,
          entityManager
        );
      } else if (metadata.webinarId) {
        // Handle webinar payment success
        await this.updateWebinarPaymentStatus(
          metadata.webinarId,
          "paid",
          data,
          entityManager
        );
      } else if (metadata.adId) {
        // Handle ad payment success
        await this.updateAdPaymentStatus(
          metadata.adId,
          "paid",
          data,
          entityManager
        );
      }
    } catch (err) {
      console.error("Error processing successful payment:", err);
    }
  }

  private static async handleFailedPayment(data: any, entityManager: any) {
    try {
      const { reference, metadata } = data;

      console.log("Processing failed payment:", { reference, metadata });

      // Update payment status to failed
      if (metadata.milestoneId) {
        await this.updateMilestonePaymentStatus(
          metadata.milestoneId,
          "failed",
          data,
          entityManager
        );
      } else if (metadata.webinarId) {
        await this.updateWebinarPaymentStatus(
          metadata.webinarId,
          "failed",
          data,
          entityManager
        );
      } else if (metadata.adId) {
        await this.updateAdPaymentStatus(
          metadata.adId,
          "failed",
          data,
          entityManager
        );
      }
    } catch (err) {
      console.error("Error processing failed payment:", err);
    }
  }

  private static async handleSuccessfulTransfer(data: any, entityManager: any) {
    try {
      const { transfer_code, amount, recipient, metadata } = data;

      console.log("Processing successful transfer:", {
        transfer_code,
        amount: amount / 100,
        recipient,
        metadata,
      });

      // Handle successful payout logic here
    } catch (err) {
      console.error("Error processing successful transfer:", err);
    }
  }

  private static async handleFailedTransfer(data: any, entityManager: any) {
    try {
      const { transfer_code, metadata } = data;

      console.log("Processing failed transfer:", { transfer_code, metadata });

      // Handle failed payout logic here
    } catch (err) {
      console.error("Error processing failed transfer:", err);
    }
  }

  private static async updateMilestonePaymentStatus(
    milestoneId: string,
    status: string,
    paymentData: any,
    entityManager: any
  ) {
    const { Milestone } = require("../../database/entity/Milestone");

    const milestone = await entityManager.findOne(Milestone, {
      where: { id: milestoneId },
    });

    if (milestone) {
      milestone.paymentStatus = status;
      milestone.paymentDetails = paymentData;
      if (status === "paid") {
        milestone.state = "ACTIVE";
      }
      await entityManager.save(Milestone, milestone);
      // Notify client and contractor about payment result (best-effort)
      try {
        const userRepo = entityManager.getRepository(require('../../database/entity/User').User || 'User');
        const client = await userRepo.findOne({ where: { id: milestone.job?.authorId }, select: ["id", "email", "firstName", "lastName"] });
        let contractor = null as any;
        if (milestone.contractor && (milestone.contractor as any).id) {
          contractor = await userRepo.findOne({ where: { id: (milestone.contractor as any).id }, select: ["id", "email", "firstName", "lastName"] });
        }

        const statusLabel = status || 'unknown';

        if (client && client.email) {
          const name = `${client.firstName || ''} ${client.lastName || ''}`.trim() || 'User';
          const html = `
            <p>Hi ${name},</p>
            <p>Your payment for milestone <strong>${milestone.id}</strong> on job <strong>${milestone.jobId}</strong> has a status of <strong>${statusLabel}</strong>.</p>
            <p>Message: ${paymentData?.message || paymentData?.gateway_response || ''}</p>
            <p>Thank you for using Buildeezy.</p>
          `;
          const { sendSimpleMail } = require('../../services/mail');
          sendSimpleMail({ to: client.email, subject: `Milestone payment ${statusLabel}`, html }).catch((err: any) => console.error('[PaystackService] Failed to send milestone payment email to client:', err));
        }

        if (contractor && contractor.email) {
          const name = `${contractor.firstName || ''} ${contractor.lastName || ''}`.trim() || 'User';
          const html = `
            <p>Hi ${name},</p>
            <p>The payment for milestone <strong>${milestone.id}</strong> on job <strong>${milestone.jobId}</strong> has a status of <strong>${statusLabel}</strong>. This may affect when the milestone becomes active.</p>
            <p>Message: ${paymentData?.message || paymentData?.gateway_response || ''}</p>
            <p>Thank you for using Buildeezy.</p>
          `;
          const { sendSimpleMail } = require('../../services/mail');
          sendSimpleMail({ to: contractor.email, subject: `Milestone payment ${statusLabel}`, html }).catch((err: any) => console.error('[PaystackService] Failed to send milestone payment email to contractor:', err));
        }
      } catch (err) {
        console.error('[PaystackService] Error sending milestone payment emails:', err);
      }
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
      // Notify webinar owner about payment
      try {
        const userRepo = entityManager.getRepository(require('../../database/entity/User').User || 'User');
        const owner = await userRepo.findOne({ where: { id: webinar.userId }, select: ["id", "email", "firstName", "lastName"] });
        if (owner && owner.email) {
          const name = `${owner.firstName || ''} ${owner.lastName || ''}`.trim() || 'User';
          const html = `
            <p>Hi ${name},</p>
            <p>Your payment for the webinar titled <strong>${webinar.title}</strong> has a status of <strong>${status}</strong>.</p>
            <p>Message: ${paymentData?.message || paymentData?.gateway_response || ''}</p>
            <p>Thank you for using Buildeezy.</p>
          `;
          const { sendSimpleMail } = require('../../services/mail');
          sendSimpleMail({ to: owner.email, subject: `Webinar payment ${status}`, html }).catch((err: any) => console.error('[PaystackService] Failed to send webinar payment email to owner:', err));
        }
      } catch (err) {
        console.error('[PaystackService] Error sending webinar payment email:', err);
      }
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
      // Notify advertisement author about payment
      try {
        const userRepo = entityManager.getRepository(require('../../database/entity/User').User || 'User');
        const author = await userRepo.findOne({ where: { id: ad.authorId }, select: ["id", "email", "firstName", "lastName"] });
        if (author && author.email) {
          const name = `${author.firstName || ''} ${author.lastName || ''}`.trim() || 'User';
          const html = `
            <p>Hi ${name},</p>
            <p>Your payment for advertisement <strong>${ad.id}</strong> has a status of <strong>${status}</strong>.</p>
            <p>Message: ${paymentData?.message || paymentData?.gateway_response || ''}</p>
            <p>Thank you for using Buildeezy.</p>
          `;
          const { sendSimpleMail } = require('../../services/mail');
          sendSimpleMail({ to: author.email, subject: `Ad payment ${status}`, html }).catch((err: any) => console.error('[PaystackService] Failed to send ad payment email to author:', err));
        }
      } catch (err) {
        console.error('[PaystackService] Error sending ad payment email:', err);
      }
    }
  }

  // Create payment for mobile money
  static async createMobileMoneyPayment(paymentDto: {
    email: string;
    amount: number;
    currency?: string;
    reference?: string; // Add explicit reference parameter
    callback_url?: string;
    metadata?: any;
    mobile_money?: {
      phone: string;
      provider: string;
    };
  }) {
    const url = `${this.baseUrl}/transaction/initialize`;

    // Generate reference if not provided
    const reference =
      paymentDto.reference ||
      `mm_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;

    const payload = {
      email: paymentDto.email,
      amount: Math.round(paymentDto.amount * 100), // Convert to kobo/pesewas and ensure integer
      currency: paymentDto.currency || "GHS", // Default to Ghana Cedis for mobile money
      reference: reference, // Use explicit reference
      channels: ["mobile_money"], // Restrict to mobile money only
      callback_url: paymentDto.callback_url,
      metadata: {
        ...paymentDto.metadata,
        payment_method: "mobile_money",
      },
    };

    try {
      const response = await axios.post(url, payload, {
        headers: this.getHeaders(),
      });

      console.log("Mobile Money Payment Response:", response.data);

      // Ensure we return the reference that was actually used
      if (response.data.status && response.data.data) {
        response.data.data.reference = reference;
      }

      return response.data;
    } catch (err) {
      console.error("Error creating mobile money payment:", err);
      throw new Error(`Failed to create mobile money payment: ${err.message}`);
    }
  }

  // Get transaction status
  static async getTransactionStatus(reference: string) {
    const url = `${this.baseUrl}/transaction/verify/${reference}`;

    try {
      const response = await axios.get(url, {
        headers: this.getHeaders(),
      });
      return response.data;
    } catch (err) {
      console.error("Error getting transaction status:", err);
      throw new Error(`Failed to get transaction status: ${err.message}`);
    }
  }
  // Add a method to get transaction status with more detailed information
  static async getTransactionDetails(reference: string) {
    const url = `${this.baseUrl}/transaction/verify/${reference}`;

    try {
      const response = await axios.get(url, {
        headers: this.getHeaders(),
      });

      const data = response.data;

      if (data.status && data.data) {
        return {
          success: true,
          status: data.data.status,
          amount: data.data.amount / 100, // Convert from kobo back to main currency
          currency: data.data.currency,
          channel: data.data.channel,
          reference: data.data.reference,
          gateway_response: data.data.gateway_response,
          paid_at: data.data.paid_at,
          created_at: data.data.created_at,
          metadata: data.data.metadata,
          raw_data: data.data,
        };
      } else {
        return {
          success: false,
          message: data.message || "Transaction not found",
          error_type: data.type || "unknown_error",
        };
      }
    } catch (err) {
      console.error("Error getting transaction details:", err);

      if (err.response?.status === 400) {
        return {
          success: false,
          message: "Transaction not found or still processing",
          error_type: "transaction_not_found",
        };
      }

      return {
        success: false,
        message: err.message,
        error_type: "network_error",
      };
    }
  }
}
