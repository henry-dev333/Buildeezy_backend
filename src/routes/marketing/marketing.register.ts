import { FastifyInstance } from 'fastify'

import { EntityManager } from 'typeorm'
import { AuthorizeHooks } from '../authorizeRequestHook'
import { registerCheckLeadsController } from './leads/checkLeads.ctrl'
import { registerSendLeadsEmailController } from './leads/sendLeadEmail.ctrl'
import { registerSendLeadsWhatsappMessageController } from './leads/sendLeadWhatsappMessage.ctrl'
import { registerMessagesHistoryController } from './messages/messagesHistory.ctrl'
interface RegisterDeps {
  authorizeHooks: AuthorizeHooks
  entityManager: EntityManager
}

export const registerMarketingRoutes =
  (app: FastifyInstance) =>
  async ({ authorizeHooks, entityManager }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook('onRequest', authorizeHooks.authorizeHook)
      registerCheckLeadsController(app, entityManager)()
      registerSendLeadsWhatsappMessageController(app)()
      registerSendLeadsEmailController(app)()
      // bird messages controllers
      registerMessagesHistoryController(app)()
      done()
    })
  }
