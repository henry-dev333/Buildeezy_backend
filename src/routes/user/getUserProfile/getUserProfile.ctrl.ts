import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import { buildUserWithAdditionalResource } from '../../resources/UserResource'

import { findUserProfileOrFail } from '../../../domain/user/findUser'

export { registerGetUserProfileController }

function registerGetUserProfileController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/user/profile',
      schema: getUserProfileSchema(),
      handler: async (req, reply) => {
        const updatedUser = await findUserProfileOrFail({ entityManager })(
          req.authorizedUserId
        )
        return reply.status(200).send({
          data: {
            ...buildUserWithAdditionalResource(updatedUser),
          },
        })
      },
    })
  }
}

function getUserProfileSchema() {
  return {
    summary: 'get authenticated user`s profile',
    description: 'get authenticated user`s profile',
    tags: ['users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    response: {
      200: {
        description: 'User profile fetched successfully',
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
