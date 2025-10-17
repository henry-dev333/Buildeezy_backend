import { FastifyInstance } from "fastify";
import type { EntityManager } from "typeorm";
import { AuthorizeHooks } from "../authorizeRequestHook";
import { registerNotifyMessageController } from "./notifyMessage.ctrl";
import {
    Messaging as FirebaseMessaging,
} from "firebase-admin/messaging";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
  firebaseMessaging: FirebaseMessaging
}

export const registerMessageRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks, firebaseMessaging }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerNotifyMessageController(app, entityManager, firebaseMessaging);
      done();
    });
  };

export default registerMessageRoutes;