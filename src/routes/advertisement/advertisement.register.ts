import { FastifyInstance } from "fastify";
import type { EntityManager } from "typeorm";

import { AuthorizeHooks } from "../authorizeRequestHook";
import { registerToggleLikeController } from "./addAdvertisementLike/addAdvertisementLike.ctrl";
import { registerGetLikesController } from "./addAdvertisementLike/getAdvertisementLike.ctrl";
import { registerAddViewController } from "./addAdvertisementViews/addAdvertisementViews.ctrl";
import { registerGetViewsController } from "./addAdvertisementViews/getAdvertisementViews.ctrl";
import registerAdsCompleteController from "./ads.ctrl";
import { registerAddCommentController } from "./advertisementComment/addAdvertisementComment.ctrl";
import { registerDeleteCommentController } from "./advertisementComment/deleteAdvertisementComment.ctrl";
import { registerGetCommentsController } from "./advertisementComment/getAdvertisementComment.ctrl";
import { registerCreateAdController } from "./createAdvertisement/createAdvertisement.ctrl";
import { registerDeleteAdController } from "./deleteAdvertisement/deleteAdvertisement.ctrl";
import { registerGetAdAnalyticsController } from "./getAdAnalytics";
import { registerGetAdController } from "./getAdvertisement/getAdvertisement.ctrl";
import { registerImpressionController } from "./impressions/impressions";
import { registerAdsController } from "./listAdvertisement/listAdvertisement.ctrl";
import { registerMyAdsController } from "./listMyAdvertisement/listMyAdvertisement.ctrl";
import { registerUpdateAdController } from "./updateAdvertisement/updateAdvertisement.ctrl";
import registerUserCountsController from "./userCounts.controller";

interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
}

export const registerAdRoutes =
  (app: FastifyInstance) =>
  async ({ authorizeHooks, entityManager }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerCreateAdController(app)({ entityManager });
      registerDeleteAdController(app)({ entityManager });
      registerUpdateAdController(app)({ entityManager });
      registerGetAdController(app)({ entityManager });
      registerAdsController(app)({ entityManager });
      registerMyAdsController(app)({ entityManager });
      registerToggleLikeController(app)({ entityManager });
      registerGetLikesController(app)({ entityManager });
      registerAddViewController(app)({ entityManager });
      registerGetViewsController(app)({ entityManager });
      registerAddCommentController(app)({ entityManager });
      registerDeleteCommentController(app)({ entityManager });
      registerGetCommentsController(app)({ entityManager });
      registerAdsCompleteController(app)({ entityManager });
      registerImpressionController(app)({entityManager});
      registerGetAdAnalyticsController(app)({entityManager});
      registerUserCountsController(app)({entityManager});
      done();
    });
  };
