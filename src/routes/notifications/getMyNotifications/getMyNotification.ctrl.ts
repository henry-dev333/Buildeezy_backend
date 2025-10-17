import { EntityManager } from 'typeorm'
import {
  selectMyNotifications,
  unreadCount,
} from '../../../domain/Notification/getNotification'
import { findUser } from '../../../domain/user/findUser'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { createNotificationSerializer } from '../serilaizers/notification.serilaizer'

export function registerListMyNotifications(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/me/notifications',
      schema: listMyNotificationsSchema(),
      handler: async (req, reply) => {
        try {
          const { page, pageSize, viewed } = req.query
          const recipient = await findUser({ entityManager })(
            req.authorizedUserId
          )
          const [notifications, total] = await selectMyNotifications({
            entityManager,
          })({
            recipientId: recipient.id,
            viewed,
            page,
            pageSize,
          }).getManyAndCount()

          const unreadNotificationsCount = await unreadCount({
            entityManager,
          })({ recipientId: recipient.id })

          const notificationResources = await createNotificationSerializer({
            entityManager,
          })(notifications)

          const totalPages = Math.ceil(total / pageSize)
          return reply.status(200).send({
            data: notificationResources,
            meta: {
              page,
              totalPages,
              totalRecords: total,
              unreadCount: unreadNotificationsCount,
            },
          })
        } catch (error) {
          // TODO currently not returning error to client, needs to be fixed
          console.log('🚀 ~ handler: ~ errorffff:', error)
          // return reply.status(500).send({
          //   error: "Internal Server Error",
          //   ...(process.env.NODE_ENV === "development" && {
          //     details: error instanceof Error ? error.message : "Unknown error",
          //   }),
          // });
        }
      },
    })
  }
}

function listMyNotificationsSchema() {
  return {
    description: 'List notifications received by the authenticated user',
    summary: 'List notifications received by the authenticated user',
    tags: ['notifications'],
    consumes: ['application/json'],
    produces: ['application/json'],

    querystring: jsonApi.object({
      properties: {
        page: {
          type: 'number',
          default: 1,
        },
        pageSize: {
          type: 'number',
          default: 5,
          maximum: 100,
          minimum: 5,
        },
        viewed: {
          type: 'boolean',
        },
      },
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              oneOf: [{ allOf: [ref('Notification')] }],
            },
          },
          meta: jsonApi.object({
            properties: {
              page: {
                type: 'number',
              },
              totalPages: {
                type: 'number',
              },
              totalRecords: {
                type: 'number',
              },
              unreadCount: {
                type: 'number',
              },
            },
          } as const),
        },
        required: ['data', 'meta'],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: 'string' },
          details: { type: 'string' },
        },
        required: ['error', 'details'],
      } as const),
    } as const,
  }
}
