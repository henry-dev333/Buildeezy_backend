import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import {
  buildOtherUserWithAdditionalResource,
} from '../../resources/UserResource'

import { findUserProfileOrFail } from '../../../domain/user/findUser'

export { registerGetUserController }

function registerGetUserController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/user/:userId',
      schema: getUserSchema(),
      handler: async (req, reply) => {
        const { userId } = req.params
        const user = await findUserProfileOrFail({ entityManager })(userId)
        return reply.status(200).send({
          data: {
            ...buildOtherUserWithAdditionalResource(user, req.query),
          },
        })
      },
    })
  }
}

function getUserSchema() {
  return {
    summary: 'get user',
    description: 'get user',
    tags: ['users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        userId: { type: 'number' },
      },
      required: ['userId'],
    } as const),

    response: {
      200: {
        description: 'User fetched successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref('UserWithAdditionalInfo')],
            },
          },
          required: ['data'],
        } as const),
      },
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}
