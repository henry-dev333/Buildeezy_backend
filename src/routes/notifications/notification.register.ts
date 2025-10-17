import { FastifyInstance } from 'fastify'
import type { EntityManager } from 'typeorm'

import { AuthorizeHooks } from '../authorizeRequestHook'
import { registerReadNotificationController } from './readNotification/readNotification.ctrl'
import { registerListMyNotifications } from './getMyNotifications/getMyNotification.ctrl'
import { registerDeviceController } from './registerDeviceToken/registerDeviceToken.ctrl'

interface RegisterDeps {
  entityManager: EntityManager
  authorizeHooks: AuthorizeHooks
}

export const registerNotificationRoutes =
  (app: FastifyInstance) =>
  async ({ authorizeHooks, entityManager }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook('onRequest', authorizeHooks.authorizeHook)
      registerReadNotificationController(app)({ entityManager })
      registerListMyNotifications(app)({ entityManager })
      registerDeviceController(app)({ entityManager })
      done()
    })
  }
