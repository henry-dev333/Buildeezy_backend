import { FastifyInstance } from 'fastify'
import type { EntityManager } from 'typeorm'

import { AuthorizeHooks } from '../authorizeRequestHook'
import { registerCreateJobController } from './createJob/createJob.ctrl'
import { registerUpdateJobController } from './updateJob/updateJob.ctrl'
import { registerDeleteJobController } from './deleteJob/deleteJob.ctrl'
import { registerMyJobsController } from './myJobs/myJobs.ctrl'
import { registerGetSingleJobController } from './getJob/getJob.ctrl'
import { registerAllJobsController } from './allJobs/allJobs.ctrl'
import { registerMyContractsController } from './myContracts/myContracts.ctrl'
import { FirebaseMessaging } from '../../domain/Notification/sendNotification'

interface RegisterDeps {
  entityManager: EntityManager
  authorizeHooks: AuthorizeHooks
  firebaseMessaging: FirebaseMessaging
}

export const registerJobRoutes =
  (app: FastifyInstance) =>
  async ({
    authorizeHooks,
    entityManager,
    firebaseMessaging,
  }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook('onRequest', authorizeHooks.authorizeHook)
      registerCreateJobController(app)({ entityManager })
      registerUpdateJobController(app)({ entityManager, firebaseMessaging })
      registerDeleteJobController(app)({ entityManager, firebaseMessaging })
      registerMyJobsController(app)({ entityManager })
      registerGetSingleJobController(app)({ entityManager })
      registerAllJobsController(app)({ entityManager })
      registerMyContractsController(app)({ entityManager })
      done()
    })
  }
