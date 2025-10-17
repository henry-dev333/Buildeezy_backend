import { EntityManager } from "typeorm";
import { AuthorizeHooks } from "../authorizeRequestHook";
import { FastifyInstance } from "fastify";
import { registerAdminLoginController } from "./login/login.ctrl";
import { registerAdminDashboardController } from "./dashboard/dashboard.ctrl";
import { registerAdminUsersController } from "./users/getUsers.ctrl";
import { registerDeactiveteUserController } from "./users/deactivateUser.ctrl";
import { registerBanUserController } from "./users/banUser.ctrl";
import { registerAdminRevenueController } from "./revenue/revenue.ctrl";
import { registerAdminUsersDataController } from "./users/usersData.ctrl";
import { registerAdminUsersManagementController } from "./users/usersManagement.ctrl";
import { registerAdminAdsManagementController } from "./advertisement/adsManagement.ctrl";
import { registerActivateUserController } from "./users/activateUser.ctrl";
import { registerApproveAdsController } from "./advertisement/approveAds.ctrl";
import { registerFlagAdsController } from "./advertisement/flagAds.ctrl";
import { registerAdminCoreController } from "./admin-core.ctrl";
import { registerReactivateRequestController } from "./users/reactivateRequests.ctrl";
import { registerEscrowController } from "./escrow/escrow.ctrl";
import { registerDisputeController } from "./dispute/dispute.ctrl";
import { registerAdsController } from "./ads/ads.ctrl";
import { registerSendGridEmailController } from "./marketing/marketing";
import { registerCategoryController } from "./categories/categories.ctrl";
import registerAdminRoleManagementController from "./role/adminRoleManagement.controller";
import { registerUpdateAdminProfileController } from "./users/adminProfile.ctrl";

type RegisterAdminouteDependacies = {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
};

export const registerAdminRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks }: RegisterAdminouteDependacies) => {
    
    // Admin login doesn't need auth protection
    registerAdminLoginController(app)({ entityManager });

    // Register the seed endpoint OUTSIDE the protected routes
    // This allows initial seeding without authentication
    registerAdminRoleManagementController(app)({ entityManager,authorizeHooks });

    // Protected admin routes
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeAdminHook);
      
      registerAdminDashboardController(app)({ entityManager });
      registerAdminUsersController(app)({ entityManager });
      registerDeactiveteUserController(app)({ entityManager });
      registerBanUserController(app)({ entityManager });
      registerActivateUserController(app)({ entityManager });
      registerAdminRevenueController(app)({ entityManager });
      registerAdminUsersDataController(app)({ entityManager });
      registerAdminUsersManagementController(app)({ entityManager });
      registerAdminAdsManagementController(app)({ entityManager });
      registerApproveAdsController(app)({ entityManager });
      registerFlagAdsController(app)({ entityManager });
      registerAdminCoreController(app)({ entityManager });
      registerReactivateRequestController(app)({ entityManager });
      registerEscrowController(app)({ entityManager });
      registerDisputeController(app)({ entityManager });
      registerAdsController(app)({ entityManager ,authorizeHooks});
      registerSendGridEmailController(app)({ entityManager });
      registerCategoryController(app)({ entityManager });
      registerUpdateAdminProfileController(app)({entityManager})
      done();
    });
  };