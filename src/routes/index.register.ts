import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { FirebaseMessaging } from "../domain/Notification/sendNotification";
import { registerAdminRoutes } from "./admin/admin.ctrl";
import { registerAdRoutes } from "./advertisement/advertisement.register";
import { registerAuthPlugins } from "./auth.plugins";
import { registerAuthRoutes } from "./auth/auth.register";
import { authorizeRequestHooks } from "./authorizeRequestHook";
import { registerBidInvitationRoutes } from "./bidInvitations/bidInvitation.register";
import { registerBidRoutes } from "./bids/bid.register";
import { registerCatalogueRoutes } from "./catalogue/catalogue.register";
import { registerConfigRoutes } from "./config/config.register";
import { registerContractorRegisterInviteRoutes } from "./contractorRegisterInvite/contractorRegisterInvite.register";
import { registerCountryCityRoutes } from "./countryCity/countryCity.register";
import { registerFileUploadRoutes } from "./fileUpload/fileUpload.register";
import { registerJobRoutes } from "./jobs/job.register";
import { registerMarketingRoutes } from "./marketing/marketing.register";
import { registerMessageRoutes } from "./messages/messages.register";
import { registerMilestoneRoutes } from "./milestone/milestone.register";
import { registerNotificationRoutes } from "./notifications/notification.register";
import registerPawapayRoutes from "./pawapay/pawapay.register";
import registerPaystackRoutes from "./paystack";
import registerPubnubRoutes from "./pubnub/pubnub.register";
import { registerRatingRoutes } from "./rating/rating.register";
import { registerStartButtonRoutes } from "./startbutton/startbutton.register";
import { registerStreamRoutes } from "./stream/stream.register";
import { registerStripeRoutes } from "./stripe/stripe.register";
import { registerTransactionRoutes } from "./transaction";
import { registerUserRoutes } from "./user/user.register";
import { registerVeriffSessionRoutes } from "./veriff/veriff.register";
import { registerWebinarRoutes } from "./webinar/webinar.register";
export { registerRouteHandlers };

interface RouteHandlersDependencies {
  entityManager: EntityManager;
  firebaseMessaging: FirebaseMessaging;
}

const registerRouteHandlers =
  (app: FastifyInstance) =>
  async ({ entityManager, firebaseMessaging }: RouteHandlersDependencies) => {
    await app.register(async (app) => {
      registerAuthPlugins(app);

      const authorizeHooks = authorizeRequestHooks({
        entityManager,
      });

      await registerAuthRoutes(app)({
        entityManager,
        authorizeHooks,
      });
      await registerUserRoutes(app)({ entityManager, authorizeHooks });
      await registerFileUploadRoutes(app)({ authorizeHooks, entityManager });
      await registerVeriffSessionRoutes(app)({ entityManager, authorizeHooks });
      await registerJobRoutes(app)({
        entityManager,
        authorizeHooks,
        firebaseMessaging,
      });
      await registerBidRoutes(app)({
        entityManager,
        authorizeHooks,
        firebaseMessaging,
      });
      await registerBidInvitationRoutes(app)({
        entityManager,
        authorizeHooks,
        firebaseMessaging,
      });
      await registerRatingRoutes(app)({
        entityManager,
        authorizeHooks,
        firebaseMessaging,
      });
      await registerAdRoutes(app)({ entityManager, authorizeHooks });
      await registerNotificationRoutes(app)({ authorizeHooks, entityManager });
      await registerCountryCityRoutes(app)({ entityManager });
      await registerAdminRoutes(app)({ authorizeHooks, entityManager });
      await registerMilestoneRoutes(app)({
        authorizeHooks,
        entityManager,
        firebaseMessaging,
      });
      await registerStreamRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerCatalogueRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerStripeRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerPaystackRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerPawapayRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerStartButtonRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerContractorRegisterInviteRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerWebinarRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerConfigRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerPubnubRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerMessageRoutes(app)({
        entityManager,
        authorizeHooks,
        firebaseMessaging,
      });

      await registerTransactionRoutes(app)({
        entityManager,
        authorizeHooks,
      });

      await registerMarketingRoutes(app)({
        entityManager,
        authorizeHooks,
      });
    });
  };
