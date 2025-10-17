import { FastifyInstance } from 'fastify'
import { EntityManager } from 'typeorm'
import { registerPhoneNumberAvailabilityController } from './checkPhoneNumberExists/checkPhoneNumberExists.ctrl'
import { registerEmailAvailabilityController } from './checkEmailExists/checkEmailExists.ctrl'
import { AuthorizeHooks } from '../authorizeRequestHook'
import { registerGetUserCategoriesController } from './userCategories/getUserCategories.ctrl'
import { registerGetProductCategoriesController } from './productCategories/getProductCategories.ctrl'
import { registerCancelRegisterationController } from './cancelRegistration/cancelRegistration.ctrl'
import { registerUpdateUserController } from './updateProfile/updateProfile.ctrl'
import { registerGetUserProfileController } from './getUserProfile/getUserProfile.ctrl'
import { registerDeleteUserPastClientController } from './deletePastClients/deletePastClients.ctrl'
import { registerGetUserController } from './getUserUser/getUserUser.ctrl'
import { registerSearchUserController } from './searchUser/searchUser.ctrl'
import { registerUsersForChatController } from './getUsersForChat/getUsersForChat.ctrl'
import { registerUpdateProfileDesignController } from './updateProfileDesign/updateProfileDesign.ctrl'
import { registerCreatePortfolioProjectController } from './createNewPortfolioProject/createNewPortfolioProject.ctrl'
import { registerUpdatePortfolioProjectController } from './updatePorfolioProject/updatePorfolioProject.ctrl'
import { registerDeletePortfolioProjectController } from './deletePortfolioProject/deletePortfolioProject.ctrl'
import { registerGetUserPortfolioController } from './getUserPortfolio/getUserPortfolio.ctrl'
import { registerGetPortfolioController } from './getPortfolio/getPortfolio.ctrl'
import { registerUserSettingsController } from './userSettings/userSettings.ctrl'
import registerClientRoleManagementController from './roles/clientRoleManagement.controller'
import registerUserRoleManagementController from './roles/userRoleManagement.controller'
import { registerGetSpecialistUsersController } from './proffesionals/professionals.ctrl'
import { registerUserProfileController } from './userProfile/user-profile.ctrl'
import { registerSearchTalentsController } from './talentSearch/searchTalents.ctrl'
import { registerGetSuggestedProfilesController } from './getSuggestedProfiles/getSuggestedProfiles.ctrl'
import { registerGetProfileCompletionController } from './getProfileCompletion/getProfileCompletion.ctrl'


type RegisterUserRouteDependacies = {
  entityManager: EntityManager
  authorizeHooks: AuthorizeHooks
}

export const registerUserRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks }: RegisterUserRouteDependacies) => {
    registerEmailAvailabilityController(app)({ entityManager })
    registerPhoneNumberAvailabilityController(app)({ entityManager })

    await app.register((app, _, done) => {
      app.addHook('onRequest', authorizeHooks.optionalAuthorizationHook)
      registerGetUserCategoriesController(app)({ entityManager })
      registerGetProductCategoriesController(app)({ entityManager })
      done()
    })

    await app.register((app, _, done) => {
      app.addHook('onRequest', authorizeHooks.authorizeHook)
      registerCancelRegisterationController(app)({ entityManager })
      registerUpdateUserController(app)({ entityManager })
      registerGetUserProfileController(app)({ entityManager })
      registerDeleteUserPastClientController(app)({ entityManager })
      registerGetUserController(app)({ entityManager })
      registerSearchUserController(app)({ entityManager })
      registerUsersForChatController(app)({ entityManager })
      registerUpdateProfileDesignController(app)({ entityManager });
      registerCreatePortfolioProjectController(app)({ entityManager });
      registerUpdatePortfolioProjectController(app)({ entityManager });
      registerDeletePortfolioProjectController(app)({ entityManager });
      registerGetUserPortfolioController(app)({ entityManager });
      registerGetPortfolioController(app)({ entityManager });
      registerUserSettingsController(app)({ entityManager });
      registerClientRoleManagementController(app)({ entityManager ,authorizeHooks});
      registerUserRoleManagementController(app)({entityManager,authorizeHooks});
      registerGetSpecialistUsersController(app)({ entityManager });
      registerUserProfileController(app)({entityManager});
      registerSearchTalentsController(app)({entityManager});
      registerGetSuggestedProfilesController(app)({entityManager});
      registerGetProfileCompletionController(app)({entityManager});
      done()
    })
  }
