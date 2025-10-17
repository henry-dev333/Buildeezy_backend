import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { registerContractorController } from "./sendInvite/sendContractor.ctrl";
import { AuthorizeHooks } from "../authorizeRequestHook";
import { registerGetContractorByTokenController } from "./getInvite/getContractor.ctrl";
import { registerGetTempContractorController } from "./TempContractor/tempContractor.ctrl";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
}

export const registerContractorRegisterInviteRoutes =
  (app: FastifyInstance) =>
  async ({ authorizeHooks, entityManager }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerContractorController(app)({ entityManager });
      registerGetContractorByTokenController(app)({ entityManager });
      registerGetTempContractorController(app)({entityManager})
      done();
    });
  };
