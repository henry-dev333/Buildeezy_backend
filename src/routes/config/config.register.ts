import { EntityManager } from "typeorm";
import { AuthorizeHooks } from "../authorizeRequestHook";
import { FastifyInstance } from "fastify";
import registerConfigController from "./config.ctrl";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
}

export const registerConfigRoutes =
  (app: FastifyInstance) =>
  async ({ authorizeHooks, entityManager }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);

      registerConfigController(app)({ entityManager });

      done();
    });
  };
