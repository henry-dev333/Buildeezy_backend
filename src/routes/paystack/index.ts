import { FastifyInstance } from "fastify";
import type { EntityManager } from "typeorm";
import registerPaystackController from "./paystack.ctrl";
import registerPaystackWebhookController from "./paystack-webhook.ctrl";
import { AuthorizeHooks } from "../authorizeRequestHook";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
}

export const registerPaystackRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks }: RegisterDeps) => {
    
    // Register protected Paystack routes (require authentication)
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerPaystackController(app)({ entityManager });
      done();
    });

    // Register webhook routes (no authentication required)
    await app.register((app, _, done) => {
      registerPaystackWebhookController(app)({ entityManager });
      done();
    });
  };

export default registerPaystackRoutes;