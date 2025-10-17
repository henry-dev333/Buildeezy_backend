import { FastifyInstance } from "fastify";
import type { EntityManager } from "typeorm";
import { AuthorizeHooks } from "../authorizeRequestHook";
import registerPubnubController from "./pubnub.ctrl";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
}

export const registerPubnubRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerPubnubController(app, entityManager);
      done();
    });
  };

export default registerPubnubRoutes;
