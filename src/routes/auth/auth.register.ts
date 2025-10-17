import { FastifyInstance } from 'fastify'
import { EntityManager } from 'typeorm'
import { registerSocialLoginController } from './login/socialLogin.ctrl'
import { registerSocialRegisterController } from './register/socialRegister.ctrl'
import { registerRegisterController } from './register/register.ctrl'
import { registerLoginController } from './login/login.ctrl'
import { registerForgotPasswordController } from './forgotPassword/forgotPassword.ctrl'
import { registerChangePasswordController } from './changePassword/changePassword.ctrl'
import { registerVerifyOtpController } from './confirmOtp/confirmOtp'
import { AuthorizeHooks, authorizeRequestHooks } from '../authorizeRequestHook'
import { registerSendOtpController } from './sendOtp/sentOtp.ctrl'
import { registUpdateSessionController } from './login/accessToken.ctrl'
import { registLogoutController } from './logout/logout.ctrl'
import { registDeactivateUserController } from './deactivateUser/deactivateUser.ctrl'
import { registerChangeUserPasswordController } from './changePassword/changeUserPassword.ctrl'
import { registerReactiveUserAccountRequestController } from './reactiveAccountRequest/reactiveRequest.ctrl'
import { facebookCallbackRoute } from './facebookCallback';

type RegisterAuthRouteDependacies = {
  entityManager: EntityManager
  authorizeHooks: AuthorizeHooks
}

export const registerAuthRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks }: RegisterAuthRouteDependacies) => {
    registerSocialLoginController(app)({ entityManager })
    registerSocialRegisterController(app)({ entityManager })
    registerRegisterController(app)({ entityManager })
    registerLoginController(app)({ entityManager })
    registerForgotPasswordController(app)({ entityManager })
    registerChangePasswordController(app)({ entityManager })
    registerVerifyOtpController(app)({ entityManager })
    registerSendOtpController(app)({ entityManager })
    registUpdateSessionController(app)({ entityManager })
    registerReactiveUserAccountRequestController(app)({ entityManager })

    await app.register((app, _, done) => {
      app.addHook('onRequest', authorizeHooks.authorizeHook)
      registLogoutController(app)({ entityManager })
      registDeactivateUserController(app)({ entityManager })
      registerChangeUserPasswordController(app)({ entityManager })
      facebookCallbackRoute(app);
      
      done()
    })
  }
