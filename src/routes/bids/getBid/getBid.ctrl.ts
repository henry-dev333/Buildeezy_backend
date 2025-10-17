import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { selectBid } from '../../../domain/bid/findBid'
import { buildBidWithJobResource } from '../../resources/bid'

export { registerGetSingleBidController }

function registerGetSingleBidController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/bids/:bidId',
      schema: getSingleBid(),
      handler: async (req, reply) => {
        const { bidId } = req.params
        const bid = await selectBid({ entityManager })({
          bidId,
          userId: req.authorizedUserId,
        }).getOne()
        if (!bid) {
          return reply.status(404).send({
            errors: [
              {
                detail: 'Bid not found',
                title: 'Bid not found',
              },
            ],
          })
        }

        return reply.status(200).send({
          data: {
            ...buildBidWithJobResource(bid, true),
          },
        })
      },
    })
  }
}

function getSingleBid() {
  return {
    description: 'Get single bid',
    summary: 'Get single bid',
    tags: ['bids'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        bidId: { type: 'string' },
      },
      required: ['bidId'],
    } as const),

    response: {
      200: {
        description: 'Bid fetched successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref('Bid')],
            },
          },
          required: ['data'],
        } as const),
      },
      404: jsonApi.errorResponse('Bid not found'),
      401: authorizedRoute.unauthorizedResponse(),
    } as const,
  }
}
