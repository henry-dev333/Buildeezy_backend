import { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { 
  getFormattedDisputeData_MilestoneFocus, 
} from '../../../domain/admin/dispute'
import { Milestone ,MILESTONE_STATE} from '../../../database/entity/Milestone'
import { PaymentAndDispute ,PAYMENT_AND_DISPUTE_STATE} from '../../../database/entity/PaymentAndDispute'

interface DisputeResponse {
  data: Array<{
    id: string
    milestoneId: string
    jobId: string
    job: string
    milestoneTitle: string
    milestoneNumber: string
    initiator: string
    category: string
    totalJobValue: string
    milestoneEscrow: string
    startDate: string
    finishDate: string
    market: string
    paymentRequestDate: string
    initiatorDispute: string
    disputeReason: string
    responseToInitiator: string
    responseToOtherParty: string
    presolve360: boolean
    isPartOfMultipleMilestoneDispute: boolean
    priority: string
    hasDeliveredReports?: boolean
    satisfiedWithMilestone?: boolean
    resolutionOptions?: any
    presolv360EmailData?: {
      disputeReferenceNumber: string
      claimant: {
        name: string
        address: string
        email: string
        mobile: string
        userId?: string | null
      }
      respondent: {
        name: string
        address: string
        email: string
        mobile: string
        userId?: string | null
      }
      claimAmount: {
        raw: string
        formatted: string
        currency: string
      }
      arbitrationFees: {
        formatted: string
        calculation: string
      }
      claimDescription: string
      reliefSought: string
      jobContext: {
        jobTitle: string
        jobBudget?: string
        jobCategory?: string
        jobLocation?: string
        milestoneTitle: string
        milestoneDueDate?: Date
        milestoneDescription?: string
      }
      agreementDocuments: any[]
      timeline: {
        jobCreated?: Date
        milestoneCreated: Date
        disputeCreated?: Date
        lastUpdated: Date
      }
      disputeContext: {
        hasDeliveredReports?: boolean
        satisfiedWithMilestone?: boolean
        compromiseAreas?: string
        nonCompromisableItems?: string
        rectificationProcedureAgreed?: boolean
        anyUnmovableDeadlines?: string
        statement?: string
      }
      paymentDetails: {
        serviceFees?: string
        platformFees?: string
        totalAmount?: string
        paymentStatus?: string
        paymentId?: string
        paymentMethodProvider?: string
      }
    }
  }>
  meta: {
    page: number
    totalPages: number
    totalRecords: number
  }
}

export function registerDisputeController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // GET endpoint for fetching dispute data with enhanced filtering
    app.typedRoute({
      method: 'GET',
      url: '/admin/disputes',
      schema: getDisputesSchema(),
      handler: async (req, reply) => {
        try {
          const { page = 1, pageSize = 10, search, status, disputeType } = req.query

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

          const response = await getFormattedDisputeData_MilestoneFocus(
            entityManager, 
            page, 
            pageSize, 
            search, 
            status,
            disputeType
          )

          return reply.status(200).send(response)
        } catch (err) {
          console.error('Error fetching dispute data:', err)
          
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

    // GET endpoint for fetching dispute by ID with Presolv360 data
    app.typedRoute({
      method: 'GET',
      url: '/admin/disputes/:id',
      schema: getDisputeByIdSchema(),
      handler: async (req, reply) => {
        try {
          const { id: milestoneId } = req.params

          if (!milestoneId) {
            return reply.status(400).send({
              error: 'Milestone ID is required'
            })
          }

          // Get single dispute data using the same service function with page size 1
          const response = await getFormattedDisputeData_MilestoneFocus(
            entityManager, 
            1, 
            1, 
            undefined, // no search
            undefined, // no status filter
            undefined  // no dispute type filter
          )

          // Filter to get only the requested milestone
          const disputeData = response.data.find(item => item.milestoneId === milestoneId)

          if (!disputeData) {
            return reply.status(404).send({
              error: 'Disputed milestone not found'
            })
          }

          return reply.status(200).send({
            data: disputeData
          })
        } catch (err) {
          console.error('Error fetching dispute by ID:', err)
          return reply.status(500).send({ 
            error: 'Internal Server Error',
            ...(process.env.NODE_ENV === 'development' && { 
              details: err instanceof Error ? err.message : 'Unknown error'
            })
          })
        }
      },
    })

    // POST endpoint for generating Presolv360 email template
    app.typedRoute({
      method: 'POST',
      url: '/admin/disputes/:id/presolv360-email',
      schema: getPresolv360EmailSchema(),
      handler: async (req, reply) => {
        try {
          const { id: milestoneId } = req.params

          if (!milestoneId) {
            return reply.status(400).send({
              error: 'Milestone ID is required'
            })
          }

          // Get dispute data with Presolv360 email template data
          const response = await getFormattedDisputeData_MilestoneFocus(
            entityManager, 
            1, 
            1000, // Large page size to ensure we get the record
            undefined,
            undefined,
            undefined
          )

          const disputeData = response.data.find(item => item.milestoneId === milestoneId)

          if (!disputeData || !disputeData.presolv360EmailData) {
            return reply.status(404).send({
              error: 'Dispute or Presolv360 email data not found'
            })
          }

          return reply.status(200).send({
            data: {
              milestoneId,
              presolv360EmailData: disputeData.presolv360EmailData,
              generatedAt: new Date().toISOString()
            },
            message: 'Presolv360 email template data generated successfully'
          })
        } catch (err) {
          console.error('Error generating Presolv360 email template:', err)
          return reply.status(500).send({ 
            error: 'Internal Server Error',
            ...(process.env.NODE_ENV === 'development' && { 
              details: err instanceof Error ? err.message : 'Unknown error'
            })
          })
        }
      },
    })

    // PUT endpoint for updating dispute status
    app.typedRoute({
      method: 'PUT',
      url: '/admin/disputes/:id/status',
      schema: getUpdateDisputeStatusSchema(),
      handler: async (req, reply) => {
        try {
          const { id: milestoneId } = req.params
          const { status, resolutionNotes } = req.body

          if (!milestoneId) {
            return reply.status(400).send({
              error: 'Milestone ID is required'
            })
          }

          if (!status || status !== 'disputed') { // Simplified validation
            return reply.status(400).send({
              error: 'Valid status is required'
            })
          }

          const paymentAndDispute = await entityManager
            .getRepository(PaymentAndDispute)
            .findOne({
              where: { milestoneId },
              relations: ['milestone']
            })

          if (!paymentAndDispute) {
            return reply.status(404).send({
              error: 'Payment and dispute record not found'
            })
          }

          // Update the dispute status
          paymentAndDispute.state = status
          if (resolutionNotes) {
            // Using resolutionOptions or a custom field based on your entity structure
            paymentAndDispute.resolutionOptions = resolutionNotes
          }
          paymentAndDispute.updatedAt = new Date()

          await entityManager.save(paymentAndDispute)

          // Update milestone state if dispute is resolved
          if (status === PAYMENT_AND_DISPUTE_STATE.DISPUTED) { // Using available enum value
            const milestone = paymentAndDispute.milestone
            if (milestone) {
              milestone.state = MILESTONE_STATE.COMPLETED // or appropriate state
              await entityManager.save(milestone)
            }
          }

          return reply.status(200).send({
            data: {
              milestoneId,
              newStatus: status,
              updatedAt: paymentAndDispute.updatedAt.toISOString()
            },
            message: 'Dispute status updated successfully'
          })
        } catch (err) {
          console.error('Error updating dispute status:', err)
          return reply.status(500).send({ 
            error: 'Internal Server Error',
            ...(process.env.NODE_ENV === 'development' && { 
              details: err instanceof Error ? err.message : 'Unknown error'
            })
          })
        }
      },
    })

    // GET endpoint for dispute statistics
    app.typedRoute({
      method: 'GET',
      url: '/admin/disputes/stats',
      schema: getDisputeStatsSchema(),
      handler: async (req, reply) => {
        try {
          const stats = await entityManager
            .getRepository(PaymentAndDispute)
            .createQueryBuilder('paymentAndDispute')
            .leftJoin('paymentAndDispute.milestone', 'milestone')
            .select([
              'COUNT(*) as total',
              'COUNT(CASE WHEN paymentAndDispute.state = :disputed THEN 1 END) as active',
              // Using available enum values - adjust these based on your actual enum
              'COUNT(CASE WHEN paymentAndDispute.state = :completed THEN 1 END) as resolved',
              'COUNT(CASE WHEN milestone.state = :milestoneCompleted THEN 1 END) as escalated'
            ])
            .where('milestone.state = :milestoneDisputed')
            .setParameters({
              disputed: PAYMENT_AND_DISPUTE_STATE.DISPUTED,
              completed: PAYMENT_AND_DISPUTE_STATE.DISPUTED, // Adjust to actual enum value
              milestoneCompleted: MILESTONE_STATE.COMPLETED,
              milestoneDisputed: MILESTONE_STATE.DISPUTED
            })
            .getRawOne()

          return reply.status(200).send({
            data: {
              total: parseInt(stats.total) || 0,
              active: parseInt(stats.active) || 0,
              resolved: parseInt(stats.resolved) || 0,
              escalated: parseInt(stats.escalated) || 0
            }
          })
        } catch (err) {
          console.error('Error fetching dispute statistics:', err)
          return reply.status(500).send({ 
            error: 'Internal Server Error',
            ...(process.env.NODE_ENV === 'development' && { 
              details: err instanceof Error ? err.message : 'Unknown error'
            })
          })
        }
      },
    })

    // POST endpoint for adding dispute comments
    app.typedRoute({
      method: 'POST',
      url: '/admin/disputes/:id/comments',
      schema: getAddDisputeCommentSchema(),
      handler: async (req, reply) => {
        try {
          const { id: milestoneId } = req.params
          const { comment, commentedBy } = req.body

          if (!milestoneId || !comment || !commentedBy) {
            return reply.status(400).send({
              error: 'Milestone ID, comment, and commentedBy are required'
            })
          }

          const paymentAndDispute = await entityManager
            .getRepository(PaymentAndDispute)
            .findOne({ where: { milestoneId } })

          if (!paymentAndDispute) {
            return reply.status(404).send({
              error: 'Payment and dispute record not found'
            })
          }

          // Add comment to resolution options or custom field
          const timestamp = new Date().toISOString()
          const newComment = `[${timestamp}] ${commentedBy}: ${comment}`
          
          // Store comment in resolutionOptions as JSON or string based on your entity structure
          const existingComments = typeof paymentAndDispute.resolutionOptions === 'string' 
            ? paymentAndDispute.resolutionOptions 
            : JSON.stringify(paymentAndDispute.resolutionOptions || {})
          
          paymentAndDispute.resolutionOptions = existingComments 
            ? `${existingComments}\n${newComment}`
            : newComment
          
          paymentAndDispute.updatedAt = new Date()

          await entityManager.save(paymentAndDispute)

          return reply.status(201).send({
            data: {
              milestoneId,
              comment: newComment,
              addedAt: timestamp
            },
            message: 'Comment added successfully'
          })
        } catch (err) {
          console.error('Error adding dispute comment:', err)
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

function getDisputesSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Get dispute data for all milestones with enhanced filtering',
    tags: ['admin', 'disputes'],
    querystring: jsonApi.object({
      properties: {
        page: { type: 'integer', default: 1, minimum: 1 },
        pageSize: { type: 'integer', default: 10, minimum: 1, maximum: 100 },
        search: { 
          type: 'string', 
          description: 'Search by job title, initiator name, contractor name, or milestone title' 
        },
        status: { 
          type: 'string', 
          enum: ['disputed', 'resolved', 'escalated', 'all'],
          default: 'all',
          description: 'Filter by dispute status'
        },
        disputeType: { 
          type: 'string', 
          description: 'Filter by dispute type' 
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
              additionalProperties: true,
              properties: {
                id: { type: 'string' },
                milestoneId: { type: 'string' },
                jobId: { type: 'string' },
                job: { type: 'string' },
                milestoneTitle: { type: 'string' }
              },
              required: ['id', 'milestoneId', 'jobId']
            }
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

function getDisputeByIdSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Get dispute details by milestone ID including Presolv360 data',
    tags: ['admin', 'disputes'],
    params: jsonApi.object({
      properties: {
        id: { type: 'string', description: 'Milestone ID' },
      },
      required: ['id'],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              milestoneId: { type: 'string' },
              jobId: { type: 'string' },
              job: { type: 'string' },
              milestoneTitle: { type: 'string' },
              presolv360EmailData: { 
                type: 'object', 
                additionalProperties: true 
              }
            },
            required: ['id', 'milestoneId', 'jobId'],
          },
        },
        required: ['data'],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: 'string' },
        },
        required: ['error'],
      } as const),
      404: jsonApi.object({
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

function getPresolv360EmailSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Generate Presolv360 email template data for dispute',
    tags: ['admin', 'disputes', 'presolv360'],
    params: jsonApi.object({
      properties: {
        id: { type: 'string', description: 'Milestone ID' },
      },
      required: ['id'],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'object',
            properties: {
              milestoneId: { type: 'string' },
              presolv360EmailData: { type: 'object' },
              generatedAt: { type: 'string' }
            },
            required: ['milestoneId', 'presolv360EmailData', 'generatedAt'],
          },
          message: { type: 'string' }
        },
        required: ['data', 'message'],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: 'string' },
        },
        required: ['error'],
      } as const),
      404: jsonApi.object({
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

function getUpdateDisputeStatusSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Update dispute status',
    tags: ['admin', 'disputes'],
    params: jsonApi.object({
      properties: {
        id: { type: 'string', description: 'Milestone ID' },
      },
      required: ['id'],
    } as const),
    body: jsonApi.object({
      properties: {
        status: { 
          type: 'string', 
          enum: ['disputed'], // Using only available enum values - adjust based on your actual enum
          description: 'New dispute status' 
        },
        resolutionNotes: { 
          type: 'string', 
          description: 'Optional resolution notes' 
        },
      },
      required: ['status'],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'object',
            properties: {
              milestoneId: { type: 'string' },
              newStatus: { type: 'string' },
              updatedAt: { type: 'string' },
            },
            required: ['milestoneId', 'newStatus', 'updatedAt'],
          },
          message: { type: 'string' },
        },
        required: ['data', 'message'],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: 'string' },
        },
        required: ['error'],
      } as const),
      404: jsonApi.object({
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

function getDisputeStatsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Get dispute statistics',
    tags: ['admin', 'disputes'],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'object',
            properties: {
              total: { type: 'number' },
              active: { type: 'number' },
              resolved: { type: 'number' },
              escalated: { type: 'number' },
            },
            required: ['total', 'active', 'resolved', 'escalated'],
          },
        },
        required: ['data'],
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

function getAddDisputeCommentSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Add comment to dispute',
    tags: ['admin', 'disputes'],
    params: jsonApi.object({
      properties: {
        id: { type: 'string', description: 'Milestone ID' },
      },
      required: ['id'],
    } as const),
    body: jsonApi.object({
      properties: {
        comment: { type: 'string', description: 'Comment text' },
        commentedBy: { type: 'string', description: 'Name of commenter' },
      },
      required: ['comment', 'commentedBy'],
    } as const),
    response: {
      201: jsonApi.object({
        properties: {
          data: {
            type: 'object',
            properties: {
              milestoneId: { type: 'string' },
              comment: { type: 'string' },
              addedAt: { type: 'string' },
            },
            required: ['milestoneId', 'comment', 'addedAt'],
          },
          message: { type: 'string' },
        },
        required: ['data', 'message'],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: 'string' },
        },
        required: ['error'],
      } as const),
      404: jsonApi.object({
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