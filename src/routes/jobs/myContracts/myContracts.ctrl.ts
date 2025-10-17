import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUser } from '../../../domain/user/findUser'
import { selectMyActiveJobs } from '../../../domain/job/getJob'
import { buildJobResource } from '../../resources/job'
import { parseFilterQuery } from '../../../utility/commonFunction'

export { registerMyContractsController }

function registerMyContractsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/user/my-contracts',
      schema: getMyJobs(),
      handler: async (req, reply) => {
        try {
          const { page, pageSize, query } = req.query
          const jobState = req.query.state
            ? parseFilterQuery(req.query.state)
            : ['filled', 'completed']
          const user = await findUser({ entityManager })(req.authorizedUserId)
          const [jobs, total] = await selectMyActiveJobs({
            entityManager,
          })({
            contractorId: user.id,
            page,
            pageSize,
            state: jobState,
            query,
          }).getManyAndCount()

          const totalPages = Math.ceil(total / pageSize)

          return reply.status(200).send({
            data: jobs.map((job) => {
              const jobData = buildJobResource(job, false);
              const groupedMilestones = {};
          
              if (Array.isArray(jobData.milestones)) {
                jobData.milestones.forEach((milestone) => {
                  const contractorId = milestone.contractorId;
                  if (!groupedMilestones[contractorId]) {
                    groupedMilestones[contractorId] = [];
                  }
                  groupedMilestones[contractorId].push(milestone);
                });
              }
          
              let milestonesByContractor = {};
          
              if (jobData.author?.id === req.authorizedUserId) {
                // Author: show all milestones grouped by contractorId
                milestonesByContractor = groupedMilestones;
              } else {
                // Contractor: show only their own contractorId milestones
                const userContractorId = req.authorizedUserId;
                if (groupedMilestones[userContractorId]) {
                  milestonesByContractor[userContractorId] = groupedMilestones[userContractorId];
                }
              }
          
              return {
                ...jobData,
                milestonesByContractor,
              };
            }),
            meta: { page, totalPages, totalRecords: total },
          });
          
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
          return reply.status(400).send(errorMessage(`Something went wrong`))
        }
      },
    })
  }
}

function getMyJobs() {
  return {
    description: 'Get my active jobs',
    summary: 'Get my active jobs',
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
        state: jsonApi.includeQuery(['filled', 'completed']),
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
      400: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  }
}

function errorMessage(message: string) {
  return {
    errors: [
      {
        title: message,
        detail: message,
      },
    ],
  }
}
