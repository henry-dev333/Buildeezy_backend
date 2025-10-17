import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { AdsService } from "../../domain/advertisement/ads.service";
import { verifyAd } from "../../domain/advertisement/verifyAd";
import {
  calculateAdFeeSchema,
  checkPaymentStatusSchema,
  confirmAdPaymentSchema,
  getPaymentMethodsSchema,
  previewPaymentSchema,
  requestAdPaymentSchema,
} from "./schema/ads.schema";


import { sendMail, TEMPLATES, SUBJECTS } from "../../services/mail"; // Import sendMail
import { User } from "../../database/entity/User";


export function registerAdsCompleteController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // EXISTING ENDPOINTS - Keep exactly as they are
    app.typedRoute({
      method: "POST",
      url: "/user/advertisement/calculate-fee",
      schema: calculateAdFeeSchema(),
      handler: async (req, reply) => {
        try {
          const { totalNumberOfProfessionalTypes, startDate, endDate } =
            req.body;
          const result = AdsService.calculateAdFee(
            totalNumberOfProfessionalTypes,
            new Date(startDate),
            new Date(endDate)
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error calculating ad fee",
            message: err.message,
          });
        }
      },
    });

    // UPDATED - Add StartButton support
    app.typedRoute({
      method: "POST",
      url: "/user/advertisement/request-payment",
      schema: requestAdPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { adId, paymentMethodProvider, currency, professionalTypes, professionalTypesLength } = req.body;
          const userId = req.authorizedUserId;

          const result = await AdsService.requestAdPayment(
            entityManager,
            adId,
            paymentMethodProvider,
            userId,
            "GHS",
            professionalTypes,
            professionalTypesLength
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error requesting ad payment",
            message: err.message,
          });
        }
      },
    });

    
    
    app.typedRoute({
      method: "POST",
      url: "/user/advertisement/confirm-payment",
      schema: confirmAdPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { adId } = req.body;
          const result = await AdsService.confirmAdPayment(entityManager, adId);
          // Trigger ad verification after successful payment confirmation
          await verifyAd({ entityManager })({adId});
          
          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error confirming ad payment",
            message: err.message,
          });
        }
      },
    });

    // NEW ENDPOINTS - Following your exact pattern
    app.typedRoute({
      method: "GET",
      url: "/user/advertisement/payment-methods",
      schema: getPaymentMethodsSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const result = await AdsService.getAvailablePaymentMethods(
            entityManager,
            userId
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error getting payment methods",
            message: err.message,
          });
        }
      },
    });

    // FIXED - Proper type handling for professionalTypes
    app.typedRoute({
      method: "POST",
      url: "/user/advertisement/preview-payment",
      schema: previewPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { professionalTypes, startDate, endDate } = req.body as {
            professionalTypes?: string[];
            startDate: string;
            endDate: string;
          };
          const userId = req.authorizedUserId;

          // Safe type checking for professionalTypes
          const professionalTypesLength = professionalTypes && Array.isArray(professionalTypes)
            ? professionalTypes.length
            : 1;

          const result = await AdsService.previewPaymentAmounts(
            entityManager,
            userId,
            professionalTypesLength,
            new Date(startDate),
            new Date(endDate)
          );

          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error previewing payment",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/user/advertisement/:adId/payment-status",
      schema: checkPaymentStatusSchema(),
      handler: async (req, reply) => {
        try {
          const { adId } = req.params as { adId: string };
          const result = await AdsService.checkAdPaymentStatus(
            entityManager,
            adId
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error checking payment status",
            message: err.message,
          });
        }
      },
    });
  };
}

export default registerAdsCompleteController;