import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { readNotification } from '../../../domain/Notification/readNotification'

export { registerReadNotificationController }

function registerReadNotificationController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/me/notifications/:notificationId/read',
      schema: readNotificationSchema(),
      handler: async (req, reply) => {
        const { notificationId } = req.params

        const found = await readNotification({ entityManager })({
          recipientId: req.authorizedUserId,
          notificationId,
        })

        if (!found) {
          return reply.status(404).send({
            errors: [{ title: 'Notification not found' }],
          })
        }

        return reply.status(204).send()
      },
    })
  }
}

function readNotificationSchema() {
  return {
    description: 'Mark a notification as read',
    summary: 'Mark a notification as read',
    tags: ['notifications'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        notificationId: { type: 'string' },
      },
      required: ['notificationId'],
    } as const),

    response: {
      204: jsonApi.emptyResponse('Notification marked as read'),
      400: jsonApi.validationErrorResponse(),
      401: authorizedRoute.unauthorizedResponse(),
      404: jsonApi.errorResponse('Notification not found'),
    } as const,
  }
}
