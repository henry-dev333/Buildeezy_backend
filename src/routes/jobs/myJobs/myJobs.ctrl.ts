import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUser } from '../../../domain/user/findUser'
import { selectMyJobs } from '../../../domain/job/getJob'
import { buildJobWithBidsResource } from '../../resources/job'
import { STATE } from '../../../database/entity/Job'
import { parseFilterQuery } from '../../../utility/commonFunction'

export { registerMyJobsController }

function registerMyJobsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/user/my-jobs',
      schema: getMyJobs(),
      handler: async (req, reply) => {
        const { page, pageSize, state, query } = req.query
        const jobState = state
          ? parseFilterQuery(state)
          : [...Object.values(STATE)]
        const user = await findUser({ entityManager })(req.authorizedUserId)
        const [jobs, total] = await selectMyJobs({
          entityManager,
        })({
          authorId: user.id,
          page,
          pageSize,
          state: jobState,
          query,
        }).getManyAndCount()

        const totalPages = Math.ceil(total / pageSize)

        return reply.status(200).send({
          data: jobs.map((job) => ({
            ...buildJobWithBidsResource(job, true),
          })),
          meta: { page, totalPages, totalRecords: total },
        })
      },
    })
  }
}

function getMyJobs() {
  return {
    description: 'Get my jobs',
    summary: 'Get my jobs',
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
          minimum: 5,
        },
        query: {
          type: 'string',
          minLength: 1,
        },
        state: jsonApi.includeQuery([...Object.values(STATE)]),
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
