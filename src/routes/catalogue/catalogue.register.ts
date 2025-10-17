import { FastifyInstance } from "fastify";
import type { EntityManager } from "typeorm";

import { AuthorizeHooks } from "../authorizeRequestHook";
import registerCatalogueController from "./catalogue.ctrl";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
}

export const registerCatalogueRoutes =
  (app: FastifyInstance) =>
  async ({ authorizeHooks, entityManager }: RegisterDeps) => {
    await app.register((app, _, done) => {
      // Add the authorization hook
      app.addHook("onRequest", authorizeHooks.authorizeHook);

      // Register Stream routes
      registerCatalogueController(app)({ entityManager });

      done();
    });
  };
