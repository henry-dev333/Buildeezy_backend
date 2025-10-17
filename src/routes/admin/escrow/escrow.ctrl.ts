import { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { 
  getFormattedEscrowData, 
} from '../../../domain/admin/escrow'

interface EscrowResponse {
  data: Array<{
    id: number
    jobTitle: string
    initiator: string
    initiatorId: number
    category: string
    totalValue: string
    milestoneCount: number
    completedMilestones: number
    finishDate: string | null
    market: string
    paymentReleased: string
    releaseEscrow: boolean
    automate: boolean
    jobState: string
    contractorId?: number
    contractorName?: string | null
    createdAt: string
    updatedAt: string
    address?: string
    estimatedItems?: any
    areaSize?: string
    roomsAffected?: string
    units?: string
    startTimePreference?: string
    jobsToBeDone?: string
    otherJobsToBeDone?: string
    specifyDetails?: string
    otherSpecifyDetails?: string
    otherUnitsDetails?: string
    city?: string
    country?: string
    roofPainting?: string
    newConstruction?: string
    comments?: string
    documents?: any
  }>
  meta: {
    page: number
    totalPages: number
    totalRecords: number
  }
}

export function registerEscrowController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // GET endpoint for fetching escrow data with enhanced filtering
    app.typedRoute({
      method: 'GET',
      url: '/admin/escrow',
      schema: getEscrowSchema(),
      handler: async (req, reply) => {
        try {
          const { page = 1, pageSize = 10, search, category, status } = req.query

          // Validate pagination parameters
          if (page < 1) {
            return reply.status(400).send({ 
              error: 'Page number must be greater than 0' 
            })
          }

          if (pageSize < 1 || pageSize > 100) {
            return reply.status(400).send({ 
              error: 'Page size must be between 1 and 100' 
            })
          }

          const response = await getFormattedEscrowData(
            entityManager, 
            page, 
            pageSize, 
            search, 
            category,
            status
          )

          return reply.status(200).send(response)
        } catch (err) {
          console.error('Error fetching escrow data:', err)
          
          // Enhanced error handling
          if (err instanceof Error) {
            // Handle specific database errors
            if (err.message.includes('invalid input syntax')) {
              return reply.status(400).send({ 
                error: 'Invalid query parameters' 
              })
            }
          }
          
          return reply.status(500).send({ 
            error: 'Internal Server Error',
            ...(process.env.NODE_ENV === 'development' && { 
              details: err instanceof Error ? err.message : 'Unknown error'
            })
          })
        }
      },
    })
  }
}

function getEscrowSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Get escrow data for all jobs with enhanced filtering',
    tags: ['admin', 'escrow'],
    querystring: jsonApi.object({
      properties: {
        page: { type: 'integer', default: 1, minimum: 1 },
        pageSize: { type: 'integer', default: 10, minimum: 1, maximum: 100 },
        search: { 
          type: 'string', 
          description: 'Search by job title, initiator name, or job ID' 
        },
        category: { 
          type: 'string', 
          description: 'Filter by job category (jobsToBeDone field)' 
        },
        status: { 
          type: 'string', 
          enum: ['active', 'completed', 'in_progress', 'cancelled', 'paused', 'all'],
          default: 'all',
          description: 'Filter by job status'
        },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: jsonApi.object({
              properties: {
                id: { type: 'string' },
                jobTitle: { type: 'string' },
                initiator: { type: 'string' },
                initiatorId: { type: 'number' },
                category: { type: 'string' },
                totalValue: { type: 'string' },
                milestoneCount: { type: 'number' },
                completedMilestones: { type: 'number' },
                // finishDate: { type: ['string', 'null'] },
                market: { type: 'string' },
                paymentReleased: { type: 'string' },
                releaseEscrow: { type: 'boolean' },
                automate: { type: 'boolean' },
                jobState: { type: 'string' },
                contractorId: { type: 'number' },
                contractorName: { type: 'string'},
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
                address: { type: 'string' },
                city: { type: 'object' },
                country: { type: 'object' },
                areaSize: { type: 'string' },
                roomsAffected: { type: 'string' },
                units: { type: 'string' },
                newConstruction: { type: 'string' },
              },
              required: ['id', 'jobTitle'],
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
      400: jsonApi.object({
        properties: {
          error: { type: 'string' },
        },
        required: ['error'],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: 'string' },
          details: { type: 'string' },
        },
        required: ['error'],
      } as const),
    },
  } as const
}