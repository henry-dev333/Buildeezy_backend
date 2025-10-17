import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { UserProfileService } from "../../../domain/user/user-profile.service";

export function registerUserProfileController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    
    // Setup Paystack recipient for user
    app.route({
      method: "POST",
      url: "/user/paystack/setup-recipient",
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const bankDetails = req.body as any;

          const result = await UserProfileService.setupPaystackRecipient(
            entityManager,
            userId,
            bankDetails
          );

          return reply.status(200).send(result);
        } catch (error) {
          return reply.status(400).send({
            error: "Failed to setup Paystack recipient",
            message: error.message,
          });
        }
      },
    });

    // Get user payment methods
    app.route({
      method: "GET",
      url: "/user/payment-methods",
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;

          const result = await UserProfileService.getUserPaymentMethods(
            entityManager,
            userId
          );

          return reply.status(200).send(result);
        } catch (error) {
          return reply.status(500).send({
            error: "Failed to fetch payment methods",
            message: error.message,
          });
        }
      },
    });

    // Update user bank details
    app.route({
      method: "PUT",
      url: "/user/bank-details",
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const bankDetails = req.body as any;

          const result = await UserProfileService.updateUserBankDetails(
            entityManager,
            userId,
            bankDetails
          );

          return reply.status(200).send(result);
        } catch (error) {
          return reply.status(400).send({
            error: "Failed to update bank details",
            message: error.message,
          });
        }
      },
    });

    // Create Paystack subaccount
    app.route({
      method: "POST",
      url: "/user/paystack/create-subaccount",
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const subaccountData = req.body as any;

          const result = await UserProfileService.createPaystackSubaccount(
            entityManager,
            userId,
            subaccountData
          );

          return reply.status(200).send(result);
        } catch (error) {
          return reply.status(400).send({
            error: "Failed to create subaccount",
            message: error.message,
          });
        }
      },
    });
  };
}