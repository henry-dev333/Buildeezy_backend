import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { StartButtonService } from "../../domain/startbutton/startbutton.service";
import {
  createStartButtonPaymentSchema,
  verifyStartButtonPaymentSchema,
  getSupportedCurrenciesSchema,
  checkCurrencySupportSchema,
  getTransactionDetailsSchema,
} from "./docs/startbutton.schema";

export function registerStartButtonController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // Initialize StartButton payment
    app.typedRoute({
      method: "POST",
      url: "/startbutton/initialize-payment",
      schema: createStartButtonPaymentSchema(),
      handler: async (req, reply) => {
        try {
          // Extract email from customer object and flatten the structure
          const { customer, ...otherData } = req.body as any;
          
          const paymentData = {
            ...otherData,
            email: customer.email, // Flatten email field as per StartButton docs
            // Remove customer object - StartButton doesn't accept nested customer
          };

          const payment = await StartButtonService.initializePayment(paymentData);

          if (payment.success) {
            reply.status(201).send({
              success: payment.success,
              message: payment.message,
              data: {
                paymentUrl: payment.data, // StartButton returns URL string in data
                reference: paymentData.reference,
              },
            });
          } else {
            reply.status(400).send({
              success: false,
              error: "Payment initialization failed",
              message: payment.message || "Payment initialization failed",
            });
          }
        } catch (err) {
          console.error("StartButton payment initialization error:", err);
          reply.status(500).send({
            success: false,
            error: "Error initializing StartButton payment",
            message: err.message,
          });
        }
      },
    });

    // Verify StartButton payment
app.typedRoute({
  method: "GET",
  url: "/startbutton/verify/:reference",
  schema: verifyStartButtonPaymentSchema(),
  handler: async (req, reply) => {
    try {
      const { reference } = req.params as { reference: string };
      const verification = await StartButtonService.verifyPayment(reference);

      if (verification.success && verification.data?.transaction) {
        const transaction = verification.data.transaction;
        
        reply.status(200).send({
          success: true,
          message: "Payment verified successfully",
          data: {
            _id: transaction._id,
            transactionReference: transaction.transactionReference,
            userTransactionReference: transaction.userTransactionReference,
            amount: transaction.amount,
            initialAmount: transaction.initialAmount,
            currency: transaction.currency,
            status: transaction.status,
            transType: transaction.transType,
            customerEmail: transaction.customerEmail,
            merchantId: transaction.merchantId,
            paymentPartnerId: transaction.paymentPartnerId,
            isRecurrent: transaction.isRecurrent,
            paymentCode: transaction.paymentCode,
            feeAmount: transaction.feeAmount,
            narration: transaction.narration,
            metadata: transaction.metadata,
            createdAt: transaction.createdAt,
            updatedAt: transaction.updatedAt
          },
        });
      } else {
        reply.status(404).send({
          success: false,
          error: "Payment not found",
          message: verification.message || "Payment verification failed"
        });
      }
    } catch (err) {
      console.error("StartButton payment verification error:", err);

      reply.status(500).send({
        success: false,
        error: "Error verifying payment",
        message: err.message || "An unexpected error occurred"
      });
    }
  },
});

    // Get supported currencies and payment methods
    app.typedRoute({
      method: "GET",
      url: "/startbutton/supported-currencies",
      schema: getSupportedCurrenciesSchema(),
      handler: async (req, reply) => {
        try {
          const supportedCurrencies = StartButtonService.getSupportedCurrencies();
          reply.status(200).send({
            success: true,
            data: supportedCurrencies,
            message: "Supported currencies retrieved successfully",
          });
        } catch (error) {
          console.error("Error fetching supported currencies:", error);
          reply.status(500).send({
            success: false,
            error: "Failed to fetch supported currencies",
            message: error.message,
          });
        }
      },
    });

    // Check if currency is supported
    app.typedRoute({
      method: "GET",
      url: "/startbutton/currency/:currency/supported",
      schema: checkCurrencySupportSchema(),
      handler: async (req, reply) => {
        try {
          const { currency } = req.params as { currency: string };
          const currencyCode = currency.toUpperCase();
          const isSupported = StartButtonService.isCurrencySupported(currencyCode);
          const paymentMethods = StartButtonService.getPaymentMethodsForCurrency(currencyCode);

          reply.status(200).send({
            success: true,
            currency: currencyCode,
            supported: isSupported,
            paymentMethods,
            message: `Currency support check completed for ${currencyCode}`,
          });
        } catch (error) {
          console.error("Error checking currency support:", error);
          reply.status(500).send({
            success: false,
            error: "Failed to check currency support",
            message: error.message,
          });
        }
      },
    });

  };
}

export default registerStartButtonController;