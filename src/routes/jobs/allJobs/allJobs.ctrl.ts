import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUser } from '../../../domain/user/findUser'
import { selectAllJobs } from '../../../domain/job/getJob'
import { buildJobResource } from '../../resources/job'
import { findUserBid } from '../../../domain/bid/findBid'

export { registerAllJobsController }

function registerAllJobsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/user/all-jobs',
      schema: getMyJobs(),
      handler: async (req, reply) => {
        try {
          const { page, pageSize, query, country } = req.query
          const user = await findUser({ entityManager })(req.authorizedUserId)
          const getQuery = await selectAllJobs({
            entityManager,
            userId: user.id,
            country
          });

          const [jobs, total] = await getQuery({
            userId: user.id,
            page,
            pageSize,
            query,
            jobTypePreference: user.jobTypePreference,
          }).getManyAndCount();

          const totalPages = Math.ceil(total / pageSize)

          return reply.status(200).send({
            data: await Promise.all(
              jobs.map(async (job) => {
                const isBidPlaced = await findUserBid({ entityManager })({
                  authorId: user.id,
                  jobId: job.id,
                })
                return {
                  ...buildJobResource(job, true),
                  isBidPlaced: isBidPlaced ? true : false,
                }
              })
            ),
            meta: { page, totalPages, totalRecords: total },
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
        }
      },
    })
  }
}

function getMyJobs() {
  return {
    description: 'Get all jobs',
    summary: 'Get all jobs',
    tags: ['jobs'],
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
          minimum: 1,
        },
        query: {
          type: 'string',
          minLength: 1,
        },
        country: {
          type: 'string',
        }
      },
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              oneOf: [{ allOf: [ref('Job')] }],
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
