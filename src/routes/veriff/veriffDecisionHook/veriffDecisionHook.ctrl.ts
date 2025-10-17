import type { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import { findCurrentVeriffSession } from '../../../domain/veriff/findVeriffSession'
import { changeSessionStatusViaDecisionHook } from '../../../domain/veriff/descisionHook'

export { registerVeriffDecisionController }

function registerVeriffDecisionController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/veriff-decision-hook',
      schema: getVeriffDecisionHookSchema(),
      handler: async (req, reply) => {
        await changeSessionStatusViaDecisionHook({
          entityManager,
        })(req.body)

        return reply.status(200).send()
      },
    })
  }
}

function getVeriffDecisionHookSchema() {
  return {
    summary: 'Veriff decision hook',
    description: 'Endpoint to handle Veriff decision hook',
    tags: ['veriff'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: {
      ...jsonApi.object({
        properties: {
          status: { type: 'string' },
          verification: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              vendorData: { type: 'string' },
              status: { type: 'string' },
              code: { type: 'string' },
              reason: { type: 'string' },
              reasonCode: { type: 'string' },
            },
            required: [
              'id',
              'vendorData',
              'status',
              'code',
              'reason',
              'reasonCode',
            ],
          },
        },
        required: ['verification', 'status'],
      } as const),
    } as const,

    response: {
      200: jsonApi.emptyResponse('Decision updated successfully'),
      400: jsonApi.errorResponse('Unable to create Veriff session'),
    } as const,
  }
}
