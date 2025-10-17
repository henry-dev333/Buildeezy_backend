import type { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUserByDetailsOrFail } from '../../../domain/user/findUser'
import {
  deleteSession,
  extractBearerToken,
  verifyAccessToken,
} from '../../../domain/token/accessToken'

export { registLogoutController }

function registLogoutController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'DELETE',
      url: '/logout',
      schema: logoutSchema(),
      handler: async (req, reply) => {
        const accessToken = extractBearerToken(req.headers.authorization)

        const user = await findUserByDetailsOrFail({ entityManager })(
          req.authorizedUserId
        )
        try {
          const { userId, userType, sessionId } = await verifyAccessToken()({
            accessToken,
          })

          if (userId !== user.id || userType !== user.userType || !sessionId) {
            reply.status(401).send({
              errors: [
                {
                  title: 'unauthorized',
                  detail: `unauthorized`,
                },
              ],
            })
          }

          await deleteSession({ entityManager })(sessionId)

          return reply.status(204).send()
        } catch (error) {
          reply.status(401).send({
            errors: [
              {
                title: 'unauthorized',
                detail: `unauthorized`,
              },
            ],
          })
        }
      },
    })
  }
}

function logoutSchema() {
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
