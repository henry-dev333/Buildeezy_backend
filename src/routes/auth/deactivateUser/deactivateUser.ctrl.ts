import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUserByDetailsOrFail } from '../../../domain/user/findUser'
import { updateUserById } from '../../../domain/user/updateUser'
import { STATUS } from '../../../database/entity/User'

export { registDeactivateUserController }

function registDeactivateUserController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'PUT',
      url: '/deactivate',
      schema: deactivateSchema(),
      handler: async (req, reply) => {
        const user = await findUserByDetailsOrFail({ entityManager })(
          req.authorizedUserId
        )
        await updateUserById({ entityManager })({
          userId: user.id,
          payload: { status: STATUS.DEACTIVETED },
        })

        return reply.status(204).send()
      },
    })
  }
}

function deactivateSchema() {
  return {
    summary: 'Logout user',
    description: 'Logout user',
    tags: ['authentication'],
    consumes: ['application/json'],
    produces: ['application/json'],

    response: {
      204: jsonApi.emptyResponse('User logged out successfully'),
      401: jsonApi.errorResponse('unauthorized'),
    } as const,
  }
}
