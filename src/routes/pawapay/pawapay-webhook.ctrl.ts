import { FastifyInstance } from "fastify";
import {
  pawapayWebhookSchema,
  webhookPayoutSchema,
  webhookRefundSchema,
} from "./docs/pawapay.schema";
import { EntityManager } from "typeorm";
import { PawapayService } from "../../domain/pawapay/pawapay.service";

export { registerPawapayWebhookController };

function registerPawapayWebhookController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // Webhook for Deposit
    app.typedRoute({
      method: "POST",
      url: "/pawapay/webhook-deposit",
      schema: pawapayWebhookSchema(),
      handler: async (req, reply) => {
        try {
          await PawapayService.handleWebhookDeposit(req.body);
          reply.status(200).send({
            received: true,
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error processing deposit webhook",
            message: err.message,
          });
        }
      },
    });

    // Webhook for Payout
    app.typedRoute({
      method: "POST",
      url: "/pawapay/webhook-payout",
      schema: webhookPayoutSchema(),
      handler: async (req, reply) => {
        try {
          await PawapayService.handleWebhookPayout(req.body);
          reply.status(200).send({
            received: true,
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error processing payout webhook",
            message: err.message,
          });
        }
      },
    });

    // Webhook for Refund
    app.typedRoute({
      method: "POST",
      url: "/pawapay/webhook-refund",
      schema: webhookRefundSchema(),
      handler: async (req, reply) => {
        try {
          await PawapayService.handleWebhookRefund(req.body);
          reply.status(200).send({
            received: true,
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error processing refund webhook",
            message: err.message,
          });
        }
      },
    });
  };
}
