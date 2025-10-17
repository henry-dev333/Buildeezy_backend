import { FastifyInstance } from "fastify";
import type { EntityManager } from "typeorm";

import { AuthorizeHooks } from "../authorizeRequestHook";
import { registerPawapayController } from "./pawapay.ctrl";
import { registerPawapayWebhookController } from "./pawapay-webhook.ctrl";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
}

export const registerPawapayRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerPawapayController(app)({ entityManager });
      done();
    });

    await app.register((app, _, done) => {
      registerPawapayWebhookController(app)({ entityManager });
      done();
    });
  };

export default registerPawapayRoutes;
