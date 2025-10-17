import { FastifyInstance } from 'fastify'
import { EntityManager } from 'typeorm'
import { AuthorizeHooks } from '../authorizeRequestHook'
import { registerCreateVeriffSessionController } from './createVeriffSession/createVeriffSession.ctrl'
import { registerGetVeriffCurrentSessionController } from './checkCurrentSession/checkCurrentSession.ctrl'

type RegisterVeriffRouteDependacies = {
  entityManager: EntityManager
  authorizeHooks: AuthorizeHooks
}

export const registerVeriffSessionRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks }: RegisterVeriffRouteDependacies) => {
    await app.register((app, _, done) => {
      app.addHook('onRequest', authorizeHooks.authorizeHook)
      registerCreateVeriffSessionController(app)({ entityManager })
      registerGetVeriffCurrentSessionController(app)({ entityManager })
      done()
    })
  }
