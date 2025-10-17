import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute } from '../../../openapi'
import {
  getRegisterPushDevice,
  registerPushDevice,
} from '../../../domain/Notification/registerDeviceToken'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

export const registerDeviceController =
  (app: AppFastifyInstance) =>
  ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/registration_tokens',
      schema: registerDeviceSchema(),
      handler: async (req, reply) => {
        const { token } = req.body.data

        const deviceToken = await getRegisterPushDevice({ entityManager })({
          ownerId: req.authorizedUserId,
          registrationToken: token,
        })

        if (deviceToken) {
          return reply.status(204).send()
        }
        await registerPushDevice({ entityManager })({
          ownerId: req.authorizedUserId,
          registrationToken: token,
        })

        return reply.status(204).send()
      },
    })
  }

function registerDeviceSchema() {
  return {
    description: 'Register token to send notifications',
    summary: 'Register token to send notifications',
    tags: ['notifications'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type('registration_token'),
            token: { type: 'string' },
          },
          required: ['type', 'token'],
        } as const),
      },
      required: ['data'],
    } as const),

    response: {
      204: jsonApi.emptyResponse('The token has been registered'),
      401: authorizedRoute.unauthorizedResponse(),
    } as const,
  }
}
