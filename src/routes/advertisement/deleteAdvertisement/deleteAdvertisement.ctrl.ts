import type { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUserCreatedAd } from '../../../domain/advertisement/findAd'
import { deleteAd } from '../../../domain/advertisement/deleteAd'

export { registerDeleteAdController }

function registerDeleteAdController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'DELETE',
      url: '/user/advertisement/:adId',
      schema: deleteAdSchema(),
      handler: async (req, reply) => {
        const { adId } = req.params
        const ad = await findUserCreatedAd({ entityManager })({
          userId: req.authorizedUserId,
          adId,
        })
        if (!ad) {
          return reply.status(404).send({
            errors: [
              {
                detail: 'Advertisement not found',
                title: 'Advertisement not found',
              },
            ],
          })
        }
        await deleteAd({ entityManager })({
          authorId: req.authorizedUserId,
          adId,
        })
        return reply.status(204).send()
      },
    })
  }
}

function deleteAdSchema() {
  return {
    summary: 'Delete ad',
    description: 'Delete ad with the provided details',
    tags: ['advertisement'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        adId: { type: 'string' },
      },
      required: ['adId'],
    } as const),

    response: {
      204: jsonApi.emptyResponse('Advertisement deleted successfully'),
      404: jsonApi.errorResponse('Advertisement not found'),
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}
