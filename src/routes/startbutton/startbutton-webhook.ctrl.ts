import { FastifyInstance, FastifyRequest } from "fastify";
import { EntityManager } from "typeorm";
import { StartButtonService } from "../../domain/startbutton/startbutton.service";
import { startButtonWebhookSchema } from "./docs/startbutton-webhook.schema";
import { jsonApi } from "../../utility/fastify-json-api-schema";

export function registerStartButtonWebhookController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // StartButton webhook endpoint
    app.typedRoute({
      method: "POST",
      url: "/startbutton-webhook",
      schema: startButtonWebhookSchema(),
      handler: async (req: FastifyRequest, reply) => {
        try {
          const webhookBody = req.body as any;

          // Extract signature from headers for verification
          const startButtonSignature = req.headers[
            "x-startbutton-signature"
          ] as string;

          // Log webhook receipt
          console.log("StartButton webhook received:", {
            event: webhookBody.event,
            reference: webhookBody.data?.reference,
            status: webhookBody.data?.status,
            timestamp: new Date().toISOString(),
          });

          // Verify webhook signature (if StartButton provides signature verification)
          if (!startButtonSignature) {
            console.warn("StartButton webhook received without signature");
          }

          // Validate required fields
          if (!webhookBody.event || !webhookBody.data) {
            return reply.status(400).send({
              success: false,
              error: "Invalid webhook payload",
              message: "Missing required fields: event, data",
            });
          }

          // Process the webhook
          const result = await StartButtonService.handleWebhook(
            webhookBody,
            startButtonSignature,
            entityManager
          );

          // Log successful processing
          console.log("StartButton webhook processed successfully:", {
            event: webhookBody.event,
            reference: webhookBody.data.reference,
            received: result.received,
          });

          // Return success response
          reply.status(200).send({
            success: true,
            message: "Webhook processed successfully",
            received: result.received,
          });
        } catch (error) {
          console.error("StartButton webhook processing error:", {
            error: error.message,
            stack: error.stack,
            body: req.body,
            headers: req.headers,
          });

          // Return error response
          reply.status(500).send({
            success: false,
            error: "Webhook processing failed",
            message: error.message,
          });
        }
      },
    });

    // Webhook status check endpoint (for debugging)
    app.typedRoute({
      method: "GET",
      url: "/startbutton-webhook/status",
      schema: {
        tags: ["startbutton"],
        description: "Check StartButton webhook endpoint status",
        response: {
          200: jsonApi.object({
            properties: {
              success: { type: "boolean" },
              message: { type: "string" },
              endpoint: { type: "string" },
              timestamp: { type: "string" },
            },
            required: ["success", "message", "endpoint", "timestamp"],
          } as const),
        },
      },
      handler: async (req, reply) => {
        reply.status(200).send({
          success: true,
          message: "StartButton webhook endpoint is active",
          endpoint: "/startbutton-webhook",
          timestamp: new Date().toISOString(),
        });
      },
    });
  };
}

export default registerStartButtonWebhookController;
