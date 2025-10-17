import { FastifyInstance } from "fastify";
import type { EntityManager } from "typeorm";

import { AuthorizeHooks } from "../authorizeRequestHook";
import { registerCreateMilestoneController } from "./postMilestone/postMilestone.ctrl";
import { registerUpdateMilestoneController } from "./updateMilestone/updateMilestone.ctrl";
import { FirebaseMessaging } from "../../domain/Notification/sendNotification";
import { registerAcceptOrRejectMilestoneController } from "./acceptOrRejectMilestone/acceptOrRejectMilestone.ctrl";
import { registerPayMilestoneController } from "./payMilestone/payMilestone.ctrl";
import { registerRaiseDisputeController } from "./raiseDispute/raiseDispute.ctrl";
import { registerDeleteMilestoneController } from "./deleteMilestone/deleteMilestone.ctrl";
import { registerRequestMilestoneController } from "./requestPayment/requestPayment.ctrl";
import { registerMilestoneController } from "./milestone.ctrl";
import { registerCancelMilestoneController } from "./cancelMilestone/cancelMilestone.ctrl";
import { registerReleasePaymentController } from "./releasePayment/releasePayment.ctrl";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
  firebaseMessaging: FirebaseMessaging;
}

export const registerMilestoneRoutes =
  (app: FastifyInstance) =>
  async ({
    authorizeHooks,
    entityManager,
    firebaseMessaging,
  }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerCreateMilestoneController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerUpdateMilestoneController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerAcceptOrRejectMilestoneController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerPayMilestoneController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerRaiseDisputeController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerDeleteMilestoneController(app)({ entityManager });
      registerRequestMilestoneController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerCancelMilestoneController(app)({
        entityManager,
      });
      registerReleasePaymentController(app)({
        entityManager,
      });

      registerMilestoneController(app)({
        entityManager,
      });
      done();
    });
  };
