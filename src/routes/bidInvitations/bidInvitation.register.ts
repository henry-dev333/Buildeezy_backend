import { FastifyInstance } from "fastify";
import type { EntityManager } from "typeorm";

import { AuthorizeHooks } from "../authorizeRequestHook";
import { FirebaseMessaging } from "../../domain/Notification/sendNotification";
import { registerBidInvitationController } from "./sendBidInvitation/createBidInvitation.ctrl";
import { registerBidInvitationRejectionController } from "./rejectBidInvitation/rejectBidInvitation.ctrl";
import { registerBidInvitationAcceptController } from "./acceptBidInvitation/acceptBidInvitation.ctrl";
import { registerUserBidInvitationsController } from "./getUserBidInvitation/getUserBidInvitations.ctrl";
import { registerUserBidInvitationsByJobIdController } from "./getUserBidInvitation/getUserBidInvitationsByJobId.ctrl";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
  firebaseMessaging: FirebaseMessaging;
}

export const registerBidInvitationRoutes =
  (app: FastifyInstance) =>
  async ({
    authorizeHooks,
    entityManager,
    firebaseMessaging,
  }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerBidInvitationController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerBidInvitationAcceptController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerBidInvitationRejectionController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerUserBidInvitationsController(app)({ entityManager });
      registerUserBidInvitationsByJobIdController(app)({ entityManager });
      done();
    });
  };
