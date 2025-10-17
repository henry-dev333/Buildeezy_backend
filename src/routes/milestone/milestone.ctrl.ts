// controllers/milestone/milestone.controller.ts
import type { EntityManager } from "typeorm";
import { AppFastifyInstance, ref } from "../../openapi";
import { jsonApi } from "../../utility/fastify-json-api-schema";
import { MilestoneService } from "../../domain/milestone/milestone.service";
import { PaymentSchedulerService } from "../../domain/milestone/payment-scheduler.service";

export function registerMilestoneController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // Request milestone payment
    app.typedRoute({
      method: "POST",
      url: "/milestone/:milestoneId/request-payment",
      schema: requestPaymentMilestoneSchema(),
      handler: async (req, reply) => {
        try {
          const { milestoneId } = req.params;
          const { paymentMethodProvider, userCurrency } = req.body.data;
          const userId = req.authorizedUserId;

          const result = await MilestoneService.requestActivatedMilestone(
            entityManager,
            milestoneId,
            paymentMethodProvider,
            userId,
            "GHS"
          );

          return reply.status(200).send({
            data: result,
          });
        } catch (error) {
          return reply.status(400).send({
            errors: [
              {
                title: "Failed to request milestone payment",
                detail: error.message,
              },
            ],
          });
        }
      },
    });

    // Confirm milestone payment
    app.typedRoute({
      method: "POST",
      url: "/milestone/:milestoneId/confirm-payment",
      schema: confirmPaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { milestoneId } = req.params;

          const result = await MilestoneService.confirmMilestonePayment(
            entityManager,
            milestoneId
          );

          return reply.status(200).send({
            data: result,
          });
        } catch (error) {
          return reply.status(400).send({
            errors: [
              {
                title: "Failed to confirm milestone payment",
                detail: error.message,
              },
            ],
          });
        }
      },
    });

    // Get available payment methods
    app.typedRoute({
      method: "GET",
      url: "/milestone/payment-methods",
      schema: getPaymentMethodsSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const result = await MilestoneService.getAvailablePaymentMethods(
            entityManager,
            userId
          );

          return reply.status(200).send({
            data: result,
          });
        } catch (error) {
          return reply.status(500).send({
            errors: [
              {
                title: "Failed to get payment methods",
                detail: error.message,
              },
            ],
          });
        }
      },
    });

    // Manual trigger auto-release (for testing/admin)
    app.typedRoute({
      method: "POST",
      url: "/milestone/trigger-auto-release",
      schema: triggerAutoReleaseSchema(),
      handler: async (req, reply) => {
        try {
          const result = await PaymentSchedulerService.triggerAutoRelease(
            entityManager
          );
          return reply.status(200).send({
            data: result,
          });
        } catch (error) {
          return reply.status(400).send({
            errors: [
              {
                title: "Failed to trigger auto-release",
                detail: error.message,
              },
            ],
          });
        }
      },
    });

    // Manual trigger reminders (for testing)
    app.typedRoute({
      method: "POST",
      url: "/milestone/trigger-reminders",
      schema: triggerRemindersSchema(),
      handler: async (req, reply) => {
        try {
          // Type the query properly
          const { testMode } = req.query as { testMode?: string };
          const testModeBoolean = testMode === "true";

          const result = await PaymentSchedulerService.triggerReminders(
            entityManager,
            testModeBoolean
          );
          return reply.status(200).send({
            data: result,
          });
        } catch (error) {
          return reply.status(400).send({
            errors: [
              {
                title: "Failed to trigger reminders",
                detail: error.message,
              },
            ],
          });
        }
      },
    });

    // Get scheduler status
    app.typedRoute({
      method: "GET",
      url: "/milestone/scheduler-status",
      schema: schedulerStatusSchema(),
      handler: async (req, reply) => {
        const status = PaymentSchedulerService.getSchedulerStatus();
        return reply.status(200).send({
          data: status,
        });
      },
    });
  };
}

// Schema definitions
function requestPaymentMilestoneSchema() {
  return {
    summary: "Request milestone payment",
    description:
      "Request payment for a milestone with specified payment method",
    tags: ["milestone"],
    params: jsonApi.object({
      properties: {
        milestoneId: { type: "string" },
      },
      required: ["milestoneId"],
    }),
    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            paymentMethodProvider: {
              type: "string",
              enum: ["stripe", "paystack", "startbutton"],
              description: "Payment method to use",
            },
            userCurrency: {
              type: "string",
              description: "Optional currency override (3-letter ISO code)",
            },
          },
          required: ["paymentMethodProvider"],
        }),
      },
      required: ["data"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" },
              paymentDetailRequest: {
                type: "object",
                additionalProperties: true,
              },
              paymentMethodProvider: { type: "string" },
              milestone: {
                type: "object",
                additionalProperties: true,
              },
            },
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
      400: jsonApi.errorResponceWithDynamiceMessage(),
    },
  };
}

function confirmPaymentSchema() {
  return {
    summary: "Confirm milestone payment",
    description: "Confirm and verify milestone payment",
    tags: ["milestone"],
    params: jsonApi.object({
      properties: {
        milestoneId: { type: "string" },
      },
      required: ["milestoneId"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" },
              milestone: {
                type: "object",
                additionalProperties: true,
              },
              paymentStatus: { type: "string" },
            },
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
      400: jsonApi.errorResponceWithDynamiceMessage(),
    },
  };
}

function getPaymentMethodsSchema() {
  return {
    summary: "Get available payment methods",
    description: "Get payment methods available for the user",
    tags: ["milestone"],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            properties: {
              stripe: {
                type: "object",
                additionalProperties: true,
              },
              startbutton: {
                type: "object",
                additionalProperties: true,
              },
              paystack: {
                type: "object",
                additionalProperties: true,
              },
              userInfo: {
                type: "object",
                additionalProperties: true,
              },
            },
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
      500: jsonApi.errorResponceWithDynamiceMessage(),
    },
  };
}

function triggerAutoReleaseSchema() {
  return {
    summary: "Trigger auto-release payments",
    description: "Manually trigger auto-release for testing/admin purposes",
    tags: ["milestone"],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            properties: {
              processedCount: { type: "number" },
              message: { type: "string" },
            },
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
      400: jsonApi.errorResponceWithDynamiceMessage(),
    },
  };
}

function schedulerStatusSchema() {
  return {
    summary: "Get scheduler status",
    description: "Get current status of the payment scheduler",
    tags: ["milestone"],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            properties: {
              isRunning: { type: "boolean" },
              scheduledJobs: { type: "number" },
              message: { type: "string" },
            },
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
    },
  };
}

function triggerRemindersSchema() {
  return {
    summary: "Trigger auto-release reminders",
    description: "Manually trigger auto-release reminders for testing purposes",
    tags: ["milestone"],
    querystring: {
      type: "object",
      properties: {
        testMode: { type: "string", enum: ["true", "false"] },
      },
    },
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            properties: {
              remindersSent: { type: "number" },
              message: { type: "string" },
            },
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
      400: jsonApi.errorResponceWithDynamiceMessage(),
    },
  };
}
