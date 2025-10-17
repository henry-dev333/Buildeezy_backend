import axios from "axios";
import {
  PawapayDepositDto,
  PawapayPaymentPageDto,
  PawapayPayoutDto,
  PawapayRefundDto,
} from "./dto/pawapay.dto"; // Ensure you've defined these DTOs accordingly
import { config } from "../token/key";

export class PawapayService {
  static async requestDeposit(pawapayDepositDto: PawapayDepositDto) {
    const url = `${config.pawapayBaseUrl}/deposits`;

    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${config.pawapayToken}`,
    };

    try {
      const response = await axios.post(url, pawapayDepositDto, { headers });
      console.log("Pawapay Deposit Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error requesting deposit from Pawapay:", err);
      throw new Error(`Failed to request deposit: ${err.message}`);
    }
  }

  static async requestPayout(pawapayPayoutDto: PawapayPayoutDto) {
    const url = `${config.pawapayBaseUrl}/payouts`;

    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${config.pawapayToken}`,
    };

    try {
      const response = await axios.post(url, pawapayPayoutDto, { headers });
      console.log("Pawapay Payout Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error requesting payout from Pawapay:", err);
      throw new Error(`Failed to request payout: ${err.message}`);
    }
  }

  static async requestRefund(pawapayRefundDto: PawapayRefundDto) {
    const url = `${config.pawapayBaseUrl}/refunds`;

    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${config.pawapayToken}`,
    };

    try {
      const response = await axios.post(url, pawapayRefundDto, { headers });
      console.log("Pawapay Refund Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error requesting refund from Pawapay:", err);
      throw new Error(`Failed to request refund: ${err.message}`);
    }
  }

  static async requestDepositPaymentPage(
    paymentDepositto: PawapayPaymentPageDto
  ) {
    const url = `${config.pawapayBaseUrl}/v1/widget/sessions`;

    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${config.pawapayToken}`,
    };

    try {
      const response = await axios.post(url, paymentDepositto, { headers });
      console.log("Pawapay Deposit Response:", response.data);
      return response.data;
    } catch (err) {
      console.error("Error requesting deposit from Pawapay:", err);
      throw new Error(`Failed to request deposit: ${err.message}`);
    }
  }

  static async handleWebhookDeposit(reqBody: any) {
    const payload = reqBody;
    const {
      status,
      depositId,
      depositedAmount,
      metadata,
      payer,
      correspondentIds,
      statementDescription,
    } = payload;

    console.log("Pawapay Webhook Payload:", payload);

    if (status === "COMPLETED") {
      await this.handleCompletedPayment(
        depositId,
        depositedAmount,
        metadata,
        payer
      );
    } else {
      console.log(`Unhandled status: ${status}`);
    }

    return { received: true };
  }

  static async handleCompletedPayment(
    depositId: string,
    depositedAmount: string,
    metadata: any,
    payer: any
  ) {
    try {
      const { orderId, customerId } = metadata;
      const payerAddress = payer.address.value;

      const transaction = {
        depositId,
        amount: depositedAmount,
        customerId,
        orderId,
        payerAddress,
        status: "COMPLETED",
        timestamp: new Date(),
      };

      console.log("Saving transaction to the database:", transaction);
      // await entityManager.save("Transaction", transaction);

      console.log("Payment completed and recorded in the system");
    } catch (err) {
      console.error("Error processing completed payment:", err);
      throw new Error("Error processing completed payment");
    }
  }

  static async handleWebhookPayout(reqBody: any) {
    const payload = reqBody;
    const {
      payoutId,
      status,
      amount,
      currency,
      country,
      correspondent,
      recipient,
      customerTimestamp,
      statementDescription,
      created,
      receivedByRecipient,
      correspondentIds,
      failureReason,
      metadata,
    } = payload;

    console.log("Pawapay Webhook Payout Payload:", payload);

    if (status === "COMPLETED") {
      await this.handleCompletedPayout(
        payoutId,
        amount,
        currency,
        country,
        correspondent,
        recipient,
        customerTimestamp,
        statementDescription,
        created,
        receivedByRecipient,
        correspondentIds,
        failureReason,
        metadata
      );
    } else {
      console.log(`Unhandled payout status: ${status}`);
    }

    return { received: true };
  }

  static async handleCompletedPayout(
    payoutId: string,
    amount: string,
    currency: string,
    country: string,
    correspondent: string,
    recipient: any,
    customerTimestamp: string,
    statementDescription: string,
    created: string,
    receivedByRecipient: string,
    correspondentIds: any,
    failureReason: any,
    metadata: any
  ) {
    try {
      const { orderId, customerId } = metadata;
      const recipientAddress = recipient.address.value; // Example: '260763456789' (MSISDN)

      const payoutTransaction = {
        payoutId,
        amount,
        currency,
        country,
        correspondent,
        recipientAddress,
        status: "COMPLETED",
        customerTimestamp,
        statementDescription,
        created,
        receivedByRecipient,
        correspondentIds,
        failureReason,
        orderId,
        customerId,
        timestamp: new Date(),
      };

      console.log(
        "Saving payout transaction to the database:",
        payoutTransaction
      );
      //   await entityManager.save("PayoutTransaction", payoutTransaction);

      console.log("Payout completed and recorded in the system");
    } catch (err) {
      console.error("Error processing completed payout:", err);
      throw new Error("Error processing completed payout");
    }
  }

  static async handleWebhookRefund(reqBody: any) {
    const payload = reqBody;
    const {
      refundId,
      status,
      amount,
      currency,
      country,
      correspondent,
      recipient,
      customerTimestamp,
      statementDescription,
      created,
      receivedByRecipient,
      correspondentIds,
      failureReason,
      metadata,
    } = payload;

    console.log("Pawapay Webhook Refund Payload:", payload);

    if (status === "COMPLETED") {
      await this.handleCompletedRefund(
        refundId,
        amount,
        currency,
        country,
        correspondent,
        recipient,
        customerTimestamp,
        statementDescription,
        created,
        receivedByRecipient,
        correspondentIds,
        failureReason,
        metadata
      );
    } else {
      console.log(`Unhandled refund status: ${status}`);
    }

    return { received: true };
  }

  static async handleCompletedRefund(
    refundId: string,
    amount: string,
    currency: string,
    country: string,
    correspondent: string,
    recipient: any,
    customerTimestamp: string,
    statementDescription: string,
    created: string,
    receivedByRecipient: string,
    correspondentIds: any,
    failureReason: any,
    metadata: any
  ) {
    try {
      const { orderId, customerId } = metadata;
      const recipientAddress = recipient.address.value; // Example: '260763456789' (MSISDN)

      const refundTransaction = {
        refundId,
        amount,
        currency,
        country,
        correspondent,
        recipientAddress,
        status: "COMPLETED",
        customerTimestamp,
        statementDescription,
        created,
        receivedByRecipient,
        correspondentIds,
        failureReason,
        orderId,
        customerId,
        timestamp: new Date(),
      };

      console.log(
        "Saving refund transaction to the database:",
        refundTransaction
      );
      //   await entityManager.save("RefundTransaction", refundTransaction);

      console.log("Refund processed and recorded in the system");
    } catch (err) {
      console.error("Error processing completed refund:", err);
      throw new Error("Error processing completed refund");
    }
  }

  static async predictCorrespondent(msisdn: string) {
    const url = `${config.pawapayBaseUrl}/v1/predict-correspondent`;

    const headers = {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.pawapayToken}`,
    };

    try {
      const response = await axios.post(url, { msisdn }, { headers });

      return {
        success: true,
        message: "Correspondent prediction successful",
        data: response.data,
      };
    } catch (err: any) {
      console.error("Error predicting correspondent:", err);
      return {
        success: false,
        message: "Failed to predict correspondent",
        error: err.message,
      };
    }
  }

  static async getDepositStatus(depositId: string) {
    const url = `${config.pawapayBaseUrl}/deposits/${depositId}`;
    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${config.pawapayToken}`,
    };

    try {
      const response = await axios.get(url, { headers });
      return {
        success: true,
        data: response.data,
      };
    } catch (err: any) {
      console.error("Error fetching deposit status:", err);
      return {
        success: false,
        message: "Failed to fetch deposit status",
        error: err.message,
      };
    }
  }
}
