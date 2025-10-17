import type { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import { changeSessionStatusViaEventHook } from '../../../domain/veriff/eventHook'
import { changeSessionStatusViaFullAutoHook } from '../../../domain/veriff/fullAutoHook'

export { registerVeriffFullAutoHookController }

function registerVeriffFullAutoHookController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/veriff-full-auto-hook',
      schema: getVeriffFullEventHookSchema(),
      handler: async (req, reply) => {
        await changeSessionStatusViaFullAutoHook({
          entityManager,
        })(req.body)

        return reply.status(200).send()
      },
    })
  }
}

function getVeriffFullEventHookSchema() {
  return {
    summary: 'Veriff event hook',
    description: 'Endpoint to handle Veriff event hook',
    tags: ['veriff'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: {
      ...jsonApi.object({
        properties: {
          status: { type: 'string' },
          sessionId: { type: 'string' },
          vendorData: { type: 'string' },
          data: {
            type: 'object',
            properties: {
              verification: {
                type: 'object',
                properties: {
                  decision: { type: 'string' },
                },
                required: ['decision'],
              },
            },
            required: ['verification'],
          },
        },
        required: ['data', 'status', 'sessionId', 'vendorData'],
      } as const),
    } as const,

    response: {
      200: jsonApi.emptyResponse('Decision updated successfully'),
      400: jsonApi.errorResponse('Unable to create Veriff session'),
    } as const,
  }
}
