import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUserByDetailsOrFail } from '../../../domain/user/findUser'
import {
  extractBearerToken,
  generateAccessToken,
  verifyRefreshToken,
} from '../../../domain/token/accessToken'
import { User } from '../../../database/entity/User'

export { registUpdateSessionController }

function registUpdateSessionController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'PUT',
      url: '/session',
      schema: updateSessionSchema(),
      handler: async (req, reply) => {
        const refreshToken = extractBearerToken(req.headers.authorization)

        try {
          const { userId, userType } = await verifyRefreshToken()({
            refreshToken,
          })

          // ENHANCED: Load user with role and permissions
          const user = await entityManager.findOne(User, {
            where: { id: userId, userType },
            relations: ['role', 'role.permissions'],
          })

          if (!user) {
            return reply.status(401).send({
              errors: [
                {
                  title: 'unauthorized',
                  detail: `unauthorized`,
                },
              ],
            })
          }

          const { accessToken } = await generateAccessToken({ entityManager })({
            userId: user.id,
            userType: user.userType,
            rememberMe: false,
          })

          // NEW: Build permissions response
          const permissions = user.role?.permissions?.map(p => ({
            id: p.id,
            name: p.name,
            type: p.type,
            category: p.category,
            scope: p.scope,
          })) || []

          const roleInfo = user.role ? {
            id: user.role.id,
            name: user.role.name,
            type: user.role.type,
            scope: user.role.scope,
            description: user.role.description || '',
          } : null

          return reply.status(200).send({
            data: {
              accessToken,
              role: roleInfo,
              permissions: permissions,
              permissionTypes: permissions.map(p => p.type),
            },
          })
        } catch (error) {
          return reply.status(401).send({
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

const description = `login is used to sign in using email and pasword.
`

function updateSessionSchema() {
  return {
    summary: 'update session details',
    description: 'Update user session and get current permissions',
    tags: ['authentication'],
    consumes: ['application/json'],
    produces: ['application/json'],

    response: {
      200: {
        description: 'User session updated successfully',
        type: 'object',
        properties: {
          data: { type: 'object' }, // Simplified
        },
      },
      401: jsonApi.errorResponse('unauthorized'),
    } as const,
  }
}