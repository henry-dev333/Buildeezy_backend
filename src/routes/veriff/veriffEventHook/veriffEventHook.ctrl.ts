import type { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import { changeSessionStatusViaEventHook } from '../../../domain/veriff/eventHook'

export { registerVeriffEventController }

function registerVeriffEventController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/veriff-event-hook',
      schema: getVeriffEventHookSchema(),
      handler: async (req, reply) => {
        await changeSessionStatusViaEventHook({
          entityManager,
        })(req.body)

        return reply.status(200).send()
      },
    })
  }
}

function getVeriffEventHookSchema() {
  return {
    summary: 'Veriff event hook',
    description: 'Endpoint to handle Veriff event hook',
    tags: ['veriff'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: {
      ...jsonApi.object({
        properties: {
          id: { type: 'string' },
          code: { type: 'string' },
          action: { type: 'string' },
          vendorData: { type: 'string' },
        },
        required: ['id', 'code', 'action', 'vendorData'],
      } as const),
    } as const,

    response: {
      200: jsonApi.emptyResponse('Decision updated successfully'),
      400: jsonApi.errorResponse('Unable to create Veriff session'),
    } as const,
  }
}
