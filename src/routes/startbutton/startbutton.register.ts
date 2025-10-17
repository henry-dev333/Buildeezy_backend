import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { registerStartButtonController } from "./startbutton.ctrl";
import { registerStartButtonWebhookController } from "./startbutton-webhook.ctrl";
import { registerStartButtonAccountsController } from "./startbutton-accounts.ctrl";
import { AuthorizeHooks } from "../authorizeRequestHook";

export function registerStartButtonRoutes(app: FastifyInstance) {
  return ({ entityManager, authorizeHooks }: { entityManager: EntityManager; authorizeHooks: AuthorizeHooks }) => {
    registerStartButtonController(app)({ entityManager });
    registerStartButtonWebhookController(app)({ entityManager });
    registerStartButtonAccountsController(app)({ entityManager, authorizeHooks });
  };
}