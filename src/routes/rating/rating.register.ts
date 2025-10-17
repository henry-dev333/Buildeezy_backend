import { FastifyInstance } from 'fastify'
import type { EntityManager } from 'typeorm'

import { AuthorizeHooks } from '../authorizeRequestHook'
import { registerGiveRatingToJobController } from './giveRating/giveRating.ctrl'
import { registerGiveExternalRatingToJobController } from './giveExternalRating/giveExternalRating.ctrl'
import { registerGetUserReviewsController } from './getUserReviews/getUserReviews.ctrl'
import { registerUpdateUserReviewController } from './updateUserReview/updateUserReview.ctrl'
import { registerGetMyGivenReviewsController } from './getUserReviews/getMyGivenReviews.ctrl'
import { FirebaseMessaging } from '../../domain/Notification/sendNotification'
import { registerGetReviewStatusController } from './getReviewStatus/getStatus.ctrl'
import { registerGetReviewUsersController } from './getUsers/getReviewUsers.ctrl'
import { registerSearchReviewUsersController } from './getUsers/searchReviewUsers.ctrl'

interface RegisterDeps {
  entityManager: EntityManager
  authorizeHooks: AuthorizeHooks
  firebaseMessaging: FirebaseMessaging
}

export const registerRatingRoutes =
  (app: FastifyInstance) =>
  async ({
    authorizeHooks,
    entityManager,
    firebaseMessaging,
  }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerGiveRatingToJobController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerGiveExternalRatingToJobController(app)({
        entityManager,
        firebaseMessaging,
      });
      registerGetUserReviewsController(app)({ entityManager });
      registerGetMyGivenReviewsController(app)({ entityManager });
      registerUpdateUserReviewController(app)({ entityManager });
      registerGetReviewStatusController(app)({entityManager});
      registerGetReviewUsersController(app)({entityManager});
      registerSearchReviewUsersController(app)({entityManager});
      done();
    });
  };
