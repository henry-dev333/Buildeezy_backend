import type { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import { findUserByDetailsOrFail } from '../../../domain/user/findUser'
import {
  createVeriffSession,
  insertVeriffSession,
} from '../../../domain/veriff/createSession'
import { findCurrentVeriffSession } from '../../../domain/veriff/findVeriffSession'

export { registerCreateVeriffSessionController }

function registerCreateVeriffSessionController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/user/veriff-session',
      schema: createVeriffSessionSchema(),
      handler: async (req, reply) => {
        try {
          const user = await findUserByDetailsOrFail({ entityManager })(
            req.authorizedUserId
          )
          const existingSession = await findCurrentVeriffSession({
            entityManager,
          })({
            userId: user.id,
            status: [
              'created',
              'Started',
              'Submitted',
              'Resubmission',
              'resubmission_requested',
            ],
          })
          if (existingSession) {
            return reply.status(200).send({
              data: {
                redirectUrl: existingSession.sessionUrl,
              },
            })
          } else {
            const veriffResponse = await createVeriffSession(user.email)
            if (veriffResponse instanceof Error) {
              return reply.status(400).send({
                errors: [
                  {
                    title: 'Unable to create veriff session',
                    detail: 'Unable to create veriff session',
                  },
                ],
              })
            }
            await insertVeriffSession(entityManager)({
              userId: user.id,
              data: veriffResponse.verification,
            })
            return reply.status(200).send({
              data: {
                redirectUrl: veriffResponse.verification.url,
              },
            })
          }
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
          return reply.status(400).send({
            errors: [
              {
                title: 'Unable to create veriff session',
                detail: 'Unable to create veriff session',
              },
            ],
          })
        }
      },
    })
  }
}

function createVeriffSessionSchema() {
  return {
    summary: 'create users veriff session',
    description: 'create users veriff session',
    tags: ['veriff'],
    consumes: ['application/json'],
    produces: ['application/json'],

    response: {
      200: {
        description: 'Veriff session created successfully',
        ...jsonApi.object({
          properties: {
            data: {
              type: 'object',
              properties: {
                redirectUrl: { type: 'string' },
              },
              required: ['redirectUrl'],
            },
          },
          required: ['data'],
        } as const),
      },
      400: jsonApi.errorResponse('Unable to create veriff session'),
    } as const,
  }
}
