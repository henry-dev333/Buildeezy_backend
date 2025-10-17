import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUser } from '../../../domain/user/findUser'
import { selectMyBids } from '../../../domain/bid/findBid'
import { buildBidWithJobResource } from '../../resources/bid'

export { registerMyBidsController }

function registerMyBidsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/user/my-bids',
      schema: getMyJobs(),
      handler: async (req, reply) => {
        const { page, pageSize } = req.query
        const user = await findUser({ entityManager })(req.authorizedUserId)
        const [bids, total] = await selectMyBids({
          entityManager,
        })({
          authorId: user.id,
          page,
          pageSize,
        }).getManyAndCount()

        const totalPages = Math.ceil(total / pageSize)

        return reply.status(200).send({
          data: bids.map((bid) => ({
            ...buildBidWithJobResource(bid, true),
          })),
          meta: { page, totalPages, totalRecords: total },
        })
      },
    })
  }
}

function getMyJobs() {
  return {
    description: 'Get my bids',
    summary: 'Get my bids',
    tags: ['bids'],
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
      },
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              oneOf: [{ allOf: [ref('Bid')] }],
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
            },
          } as const),
        },
        required: ['data', 'meta'],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
    } as const,
  }
}
