import type { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import { findUserByDetailsOrFail } from '../../../domain/user/findUser'
import { findCurrentVeriffSession } from '../../../domain/veriff/findVeriffSession'

export { registerGetVeriffCurrentSessionController }

function registerGetVeriffCurrentSessionController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/user/veriff-current-status',
      schema: getVeriffSessionSchema(),
      handler: async (req, reply) => {
        const veriffSession = await findCurrentVeriffSession({
          entityManager,
        })({ userId: req.authorizedUserId, status: ['created', 'Started'] })

        return reply.status(200).send({
          data: veriffSession && {
            id: veriffSession.id,
            sessionId: veriffSession.sessionId,
            sessionUrl: veriffSession.sessionUrl,
            sessionToken: veriffSession.sessionToken,
            status: veriffSession.status,
            responseCode: veriffSession.responseCode,
            reasonCode: veriffSession.reasonCode,
          },
        })
      },
    })
  }
}

function getVeriffSessionSchema() {
  return {
    summary: 'get users veriff session',
    description: 'get users veriff session',
    tags: ['veriff'],
    consumes: ['application/json'],
    produces: ['application/json'],

    response: {
      200: {
        description: 'Users veriff session fetched successfully',
        ...jsonApi.object({
          properties: {
            data: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                sessionId: { type: 'string' },
                sessionUrl: { type: 'string' },
                responseCode: { type: 'string' },
                status: { type: 'string' },
                sessionToken: { type: 'string' },
                reasonCode: { type: 'string' },
              },
              required: [
                'status',
                'id',
                'sessionId',
                'sessionUrl',
                'responseCode',
                'sessionToken',
                'reasonCode',
              ],
            },
          },
          required: ['data'],
        } as const),
      },
      400: jsonApi.errorResponse('Unable to create veriff session'),
    } as const,
  }
}
