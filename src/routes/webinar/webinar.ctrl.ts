import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import WebinarService from "../../domain/webinar/webinar.service";
import {
  calculateWebinarFeeSchema,
  confirmWebinarPaymentSchema,
  createWebinarSchema,
  getAllUpcomingWebinarsSchema,
  getWebinarByIdSchema,
  registerWebinarSchema,
  requestWebinarPaymentSchema,
  updateWebinarSchema,
  getWebinarPaymentMethodsSchema,
  previewWebinarPaymentSchema,
  checkWebinarPaymentStatusSchema
} from "./docs/webinar.schema";

export { registerWebinarController };

function registerWebinarController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/webinar",
      schema: createWebinarSchema(),
      handler: async (req, reply) => {
        try {
          const created = await WebinarService.create(
            req.body,
            req.authorizedUserId,
            entityManager
          );

          reply.status(201).send(created);
        } catch (err) {
          reply.status(500).send({
            error: "Error creating webinar",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "PATCH",
      url: "/webinar/:id",
      schema: updateWebinarSchema(),
      handler: async (req, reply) => {
        const { id } = req.params as { id: string };
        try {
          const updated = await WebinarService.update(
            id,
            req.body,
            entityManager
          );

          reply.status(200).send(updated);
        } catch (err) {
          reply.status(500).send({
            error: "Error updating webinar",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/webinar",
      schema: getAllUpcomingWebinarsSchema(),
      handler: async (req, reply) => {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.pageSize as string) || 10;
        const userId = req.authorizedUserId;

        try {
          const { webinars, totalRecords, totalPages } =
            await WebinarService.getAllUpcoming(
              entityManager,
              page,
              limit,
              userId
            );

          reply.status(200).send({
            data: webinars,
            meta: {
              page: page,
              totalPages: totalPages,
              totalRecords: totalRecords,
            },
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching webinars",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/webinar/register",
      schema: registerWebinarSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const { webinarId } = req.body;

          const registrationStatus = await WebinarService.registerUser(
            entityManager,
            userId,
            webinarId
          );

          reply.status(200).send({
            startDate: registrationStatus.startDate,
            timeZone: registrationStatus.timeZone,
            webinarId,
            status: registrationStatus.status,
            callId: registrationStatus.callId,
          });
        } catch (err) {
          reply.status(500).send({
            error: "Registration failed",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/webinar/:id",
      schema: getWebinarByIdSchema(),
      handler: async (req, reply) => {
        const { id } = req.params as { id: string };
        try {
          const webinar = await WebinarService.getById(id, entityManager);

          reply.status(200).send(webinar);
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching webinar",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/webinar/calculate-fee",
      schema: calculateWebinarFeeSchema(),
      handler: async (req, reply) => {
        try {
          const { totalParticipants, totalDurationInMinutes } = req.body;
          const result = WebinarService.calculateWebinarFee(
            totalParticipants,
            totalDurationInMinutes
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error calculating webinar fee",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/webinar/request-payment",
      schema: requestWebinarPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { webinarId, paymentMethodProvider, currency } = req.body;
          const userId = req.authorizedUserId;
          const result = await WebinarService.requestPayment(
            entityManager,
            webinarId,
            paymentMethodProvider,
            userId,
            "GHS" // Add currency parameter
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error requesting webinar payment",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/webinar/confirm-payment",
      schema: confirmWebinarPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { webinarId } = req.body;
          const result = await WebinarService.confirmPayment(
            entityManager,
            webinarId
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error confirming webinar payment",
            message: err.message,
          });
        }
      },
    });
    // NEW ENDPOINTS - Following the ads service pattern

    // Get available payment methods
    app.typedRoute({
      method: "GET",
      url: "/webinar/payment-methods",
      schema: getWebinarPaymentMethodsSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const result = await WebinarService.getAvailablePaymentMethods(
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

    // Preview payment amounts
    app.typedRoute({
      method: "POST",
      url: "/webinar/preview-payment",
      schema: previewWebinarPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { totalParticipants, totalDurationInMinutes } = req.body;
          const userId = req.authorizedUserId;

          const result = await WebinarService.previewPaymentAmounts(
            entityManager,
            userId,
            totalParticipants,
            totalDurationInMinutes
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

    // Check payment status
    app.typedRoute({
      method: "GET",
      url: "/webinar/:webinarId/payment-status",
      schema: checkWebinarPaymentStatusSchema(),
      handler: async (req, reply) => {
        try {
          const { webinarId } = req.params as { webinarId: string };
          const result = await WebinarService.checkPaymentStatus(
            entityManager,
            webinarId
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(400).send({
            error: "Error checking payment status",
            message: err.message,
          });

        }
      }
    });


  };
}

export default registerWebinarController;
