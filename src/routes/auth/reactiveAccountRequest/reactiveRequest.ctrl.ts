import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUserByDetails } from '../../../domain/user/findUser'
import { getReactiveAccountRequest } from '../../../domain/reactivateAccountRequest/getUserrequest'
import { addReactiveAccountRequest } from '../../../domain/reactivateAccountRequest/addRequest'

export { registerReactiveUserAccountRequestController }

function registerReactiveUserAccountRequestController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/rectivate-request',
      schema: reactiveUserAccountSchema(),
      handler: async (req, reply) => {
        const { reason, email } = req.body.data
        const user = await findUserByDetails({ entityManager })({
          email,
        })
        if (!user) {
          return reply.status(404).send({
            errors: [
              {
                title: 'User not found',
                detail: 'User not found',
              },
            ],
          })
        }
        const request = await getReactiveAccountRequest({ entityManager })({
          userId: user.id,
        })
        if (request) {
          return reply.status(400).send({
            errors: [
              {
                title: 'Request already sent',
                detail:
                  'You have already sent a request to reactive your account, Please wait for confirmation',
              },
            ],
          })
        }
        await addReactiveAccountRequest({ entityManager })({
          user,
          reason,
        })
        return reply.status(204).send()
      },
    })
  }
}

function reactiveUserAccountSchema() {
  return {
    summary: 'Reactive user acoint',
    description: 'Reactive user acoint',
    tags: ['authentication'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: jsonApi.object({
      properties: {
        data: {
          type: 'object',
          properties: {
            type: jsonApi.type('reactive_account_request'),
            email: { type: 'string' },
            reason: { type: 'string' },
          },
          required: ['type', 'email', 'reason'],
        } as const,
      },
      required: ['data'],
    } as const),

    response: {
      204: jsonApi.emptyResponse('User logged out successfully'),
      400: jsonApi.errorResponse(
        'You have already sent a request to reactive your account, Please wait for confirmation'
      ),
      404: jsonApi.errorResponse('User not found'),
    } as const,
  }
}
