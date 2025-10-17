import { FastifyInstance } from 'fastify'
import type { EntityManager } from 'typeorm'

import { AuthorizeHooks } from '../authorizeRequestHook'
import { registerAcceptBidController } from './acceptBid/acceptBid.ctrl'
import { registerRejectBidController } from './rejectBid/rejectBid.ctrl'
import { registerCancelBidController } from './cancelBid/cancelBid.ctrl'
import { registerPostBidController } from './postBid/postBid.ctrl'
import { registerMyBidsController } from './getMyBids/getMyBids.ctrl'
import { FirebaseMessaging } from '../../domain/Notification/sendNotification'
import { registerUpdateBidController } from './updateBid/updateBid.ctrl'
import { registerGetSingleBidController } from './getBid/getBid.ctrl'

interface RegisterDeps {
  entityManager: EntityManager
  authorizeHooks: AuthorizeHooks
  firebaseMessaging: FirebaseMessaging
}

export const registerBidRoutes =
  (app: FastifyInstance) =>
  async ({
    authorizeHooks,
    entityManager,
    firebaseMessaging,
  }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook('onRequest', authorizeHooks.authorizeHook)
      registerAcceptBidController(app)({ entityManager, firebaseMessaging })
      registerRejectBidController(app)({ entityManager, firebaseMessaging })
      registerCancelBidController(app)({ entityManager, firebaseMessaging })
      registerPostBidController(app)({ entityManager, firebaseMessaging })
      registerMyBidsController(app)({ entityManager })
      registerUpdateBidController(app)({ entityManager, firebaseMessaging })
      registerGetSingleBidController(app)({ entityManager })
      done()
    })
  }
