import { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { getFormattedReactivateRequests } from '../../../domain/admin/reactivateRequests'

interface ReactivateRequestResponse {
  data: Array<{
    name: string
    reason: string
    userType: string
    requestDate: string
  }>
  meta: {
    page: number
    totalPages: number
    totalRecords: number
  }
}

export function registerReactivateRequestController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/admin/reactivate-requests',
      schema: getReactivateRequestSchema(),
      handler: async (req, reply) => {
        try {
          const { page, pageSize } = req.query

          // Call the service to get formatted response directly
          const response = await getFormattedReactivateRequests(entityManager, page, pageSize)

          return reply.status(200).send(response)
        } catch (err) {
          console.error('Error fetching reactivate requests:', err)
          return reply.status(500).send({ error: 'Internal Server Error' })
        }
      },
    })
  }
}

function getReactivateRequestSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Get all reactivation requests',
    tags: ['admin'],
    querystring: jsonApi.object({
      properties: {
        page: { type: 'integer', default: 1 },
        pageSize: { type: 'integer', default: 5, minimum: 1, maximum: 100 },
      },
      required: ['page', 'pageSize'],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: jsonApi.object({
              properties: {
                name: { type: 'string' },
                reason: { type: 'string' },
                userType: { type: 'string' },
                requestDate: { type: 'string' }, 
              },
              required: ['name', 'reason', 'userType', 'requestDate'],
            } as const),
          },
          meta: {
            type: 'object',
            properties: {
              page: { type: 'number' },
              totalPages: { type: 'number' },
              totalRecords: { type: 'number' },
            },
            required: ['page', 'totalPages', 'totalRecords'],
          },
        },
        required: ['data', 'meta'],
      } as const),

      500: jsonApi.object({
        properties: {
          error: { type: 'string' },
        },
        required: ['error'],
      } as const),
    },
  } as const
}