import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { jsonApi } from "../../utility/fastify-json-api-schema";
import StripeService from "../../domain/stripe/stripe.service";
import { stripeWebhookSchema } from "./docs/stripe.schema";

export { registerStripeWebookController };

function registerStripeWebookController(app: FastifyInstance) {
  return async ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/stripe-webhook",
      schema: stripeWebhookSchema(),
      handler: async (req, reply) => {
        const sig = req.headers["stripe-signature"];
        await StripeService.handleStripeWebhook(req.body, sig, entityManager);

        return reply.status(200).send({ received: true });
      },
    });
  };
}

export default registerStripeWebookController;
