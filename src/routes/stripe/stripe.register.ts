import { FastifyInstance } from "fastify";
import type { EntityManager } from "typeorm";
import registerStripeController from "./stripe.ctrl";
import registerStripeWebookController from "./stripe-webhook.ctrl";
import { AuthorizeHooks } from "../authorizeRequestHook";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
}

export const registerStripeRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerStripeController(app)({ entityManager });
      done();
    });

    await app.register((app, _, done) => {
      registerStripeWebookController(app)({ entityManager });
      done();
    });
  };

export default registerStripeRoutes;
