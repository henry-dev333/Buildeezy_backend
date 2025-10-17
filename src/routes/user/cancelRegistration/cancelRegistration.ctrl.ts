import { EntityManager } from 'typeorm'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { AppFastifyInstance } from '../../../openapi'
import { findUserByDetailsOrFail } from '../../../domain/user/findUser'
import { deleteUser } from '../../../domain/user/deleteUser'

export { registerCancelRegisterationController }

function registerCancelRegisterationController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'DELETE',
      url: '/users/cancel-registration',
      schema: getCancelRegisterationSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId
          const user = await findUserByDetailsOrFail({ entityManager })(userId)
          await deleteUser({
            entityManager,
          })(user.id)

          return reply.status(204).send()
        } catch (error) {
          console.log('cancel', error)
        }
      },
    })
  }
}

function getCancelRegisterationSchema() {
  return {
    description: 'cancel registeration',
    summary: 'cancel registeration',
    tags: ['users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    response: {
      204: jsonApi.emptyResponse('Resgistration canceled successfully'),
    } as const,
  }
}
