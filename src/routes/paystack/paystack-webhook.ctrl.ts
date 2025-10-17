import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { PaystackService } from "../../domain/paystack/paystack.service";
import { paystackWebhookSchema } from "./docs/paystack.schema";

export { registerPaystackWebhookController };

function registerPaystackWebhookController(app: FastifyInstance) {
  return async ({ entityManager }: { entityManager: EntityManager }) => {
    
    // Paystack webhook endpoint
    app.typedRoute({
      method: "POST",
      url: "/paystack-webhook",
      schema: paystackWebhookSchema(),
      handler: async (req, reply) => {
        try {
          const paystackSignature = req.headers["x-paystack-signature"] as string;
          
          if (!paystackSignature) {
            return reply.status(400).send({
              error: "Missing Paystack signature",
              message: "x-paystack-signature header is required",
            });
          }

          // Handle the webhook
          const result = await PaystackService.handleWebhook(
            req.body,
            paystackSignature,
            entityManager
          );

          return reply.status(200).send(result);
        } catch (error) {
          console.error("Paystack webhook error:", error);
          return reply.status(400).send({
            error: "Webhook processing failed",
            message: error.message,
          });
        }
      },
    });
  };
}

export default registerPaystackWebhookController;