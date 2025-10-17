import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { PaystackService } from "../../domain/paystack/paystack.service";
import { UserProfileService } from "../../domain/user/user-profile.service";
import {
  createPaystackPaymentSchema,
  verifyPaystackPaymentSchema,
  createTransferRecipientSchema,
  initiateTransferSchema,
  getBanksSchema,
  resolveAccountSchema,
  setupPaystackRecipientSchema,
  updateBankDetailsSchema,
  createSubaccountSchema,
} from "./docs/paystack.schema";

export { registerPaystackController };

function registerPaystackController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    
    // Initialize Paystack payment
    app.typedRoute({
      method: "POST",
      url: "/paystack/initialize-payment",
      schema: createPaystackPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const payment = await PaystackService.initializePayment(req.body);
          reply.status(201).send({
            payment: payment.data,
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error initializing Paystack payment",
            message: err.message,
          });
        }
      },
    });

    // Verify Paystack payment
    app.typedRoute({
      method: "GET",
      url: "/paystack/verify/:reference",
      schema: verifyPaystackPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { reference } = req.params as { reference: string };
          const verification = await PaystackService.verifyPayment(reference);
          reply.status(200).send(verification);
        } catch (err) {
          reply.status(500).send({
            error: "Error verifying payment",
            message: err.message,
          });
        }
      },
    });

    // Get banks list
    app.typedRoute({
      method: "GET",
      url: "/paystack/banks",
      schema: getBanksSchema(),
      handler: async (req, reply) => {
        try {
          const country = (req.query as any).country || "nigeria";
          const banks = await PaystackService.getBanks(country);
          reply.status(200).send(banks);
        } catch (error) {
          reply.status(500).send({
            error: "Failed to fetch banks",
            message: error.message,
          });
        }
      },
    });

    // Resolve account number
    app.typedRoute({
      method: "POST",
      url: "/paystack/resolve-account",
      schema: resolveAccountSchema(),
      handler: async (req, reply) => {
        try {
          const { account_number, bank_code } = req.body as any;
          
          if (!account_number || !bank_code) {
            return reply.status(400).send({
              error: "Account number and bank code are required",
              message: "Both account_number and bank_code are required fields",
            });
          }

          const result = await PaystackService.resolveAccountNumber(
            account_number,
            bank_code
          );
          
          reply.status(200).send(result);
        } catch (error) {
          reply.status(500).send({
            error: "Failed to resolve account",
            message: error.message,
          });
        }
      },
    });

    // Create transfer recipient
    app.typedRoute({
      method: "POST",
      url: "/paystack/create-recipient",
      schema: createTransferRecipientSchema(),
      handler: async (req, reply) => {
        try {
          const recipientData = req.body as any;
          const userId = req.authorizedUserId;

          const result = await PaystackService.createTransferRecipient(recipientData);
          
          // Save recipient code to user profile
          if (result.status && result.data) {
            const userRepo = entityManager.getRepository("User");
            await userRepo.update(userId, {
              paystackRecipientCode: result.data.recipient_code,
            });
          }
          
          reply.status(200).send(result);
        } catch (error) {
          reply.status(500).send({
            error: "Failed to create recipient",
            message: error.message,
          });
        }
      },
    });

    // Initiate transfer (payout)
    app.typedRoute({
      method: "POST",
      url: "/paystack/initiate-transfer",
      schema: initiateTransferSchema(),
      handler: async (req, reply) => {
        try {
          const transferData = req.body as any;
          const transfer = await PaystackService.initiateTransfer(transferData);
          reply.status(200).send(transfer);
        } catch (error) {
          reply.status(500).send({
            error: "Failed to initiate transfer",
            message: error.message,
          });
        }
      },
    });

    // Setup Paystack recipient for user
    app.typedRoute({
      method: "POST",
      url: "/paystack/setup-recipient",
      schema: setupPaystackRecipientSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const bankDetails = req.body as any;

          const result = await UserProfileService.setupPaystackRecipient(
            entityManager,
            userId,
            bankDetails
          );

          reply.status(200).send(result);
        } catch (error) {
          reply.status(400).send({
            error: "Failed to setup Paystack recipient",
            message: error.message,
          });
        }
      },
    });

    // Update user bank details
    app.typedRoute({
      method: "PUT",
      url: "/paystack/user/bank-details",
      schema: updateBankDetailsSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const bankDetails = req.body as any;

          const result = await UserProfileService.updateUserBankDetails(
            entityManager,
            userId,
            bankDetails
          );

          reply.status(200).send(result);
        } catch (error) {
          reply.status(400).send({
            error: "Failed to update bank details",
            message: error.message,
          });
        }
      },
    });

    // Create Paystack subaccount
    app.typedRoute({
      method: "POST",
      url: "/paystack/create-subaccount",
      schema: createSubaccountSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const subaccountData = req.body as any;

          const result = await UserProfileService.createPaystackSubaccount(
            entityManager,
            userId,
            subaccountData
          );

          reply.status(200).send(result);
        } catch (error) {
          reply.status(400).send({
            error: "Failed to create subaccount",
            message: error.message,
          });
        }
      },
    });

    // Get transaction status
    app.typedRoute({
      method: "GET",
      url: "/paystack/transaction/:reference",
      schema: verifyPaystackPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { reference } = req.params as any;
          const result = await PaystackService.getTransactionStatus(reference);
          
          reply.status(200).send(result);
        } catch (error) {
          reply.status(500).send({
            error: "Failed to get transaction status",
            message: error.message,
          });
        }
      },
    });
  };
}

export default registerPaystackController;