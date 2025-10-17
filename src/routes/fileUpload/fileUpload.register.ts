import { FastifyInstance } from 'fastify'
import type { EntityManager } from 'typeorm'

import { AuthorizeHooks } from '../authorizeRequestHook'
import { registerUploadFileController } from './uploadDile/uploadFile.ctrl'
import { registerDeleteFileController } from './deleteFile/delete.ctrl'
import { registerMoveFileController } from './moveFile/moveFile.ctrl'

interface RegisterDeps {
  entityManager: EntityManager
  authorizeHooks: AuthorizeHooks
}

export const registerFileUploadRoutes =
  (app: FastifyInstance) =>
  async ({ authorizeHooks, entityManager }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook('onRequest', authorizeHooks.authorizeHook)
      registerUploadFileController(app, entityManager)()
      registerDeleteFileController(app)()
      registerMoveFileController(app)()
      done()
    })
  }
