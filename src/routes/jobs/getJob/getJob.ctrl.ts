import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { selectSingleJob } from '../../../domain/job/getJob'
import { buildJobResource, buildJobWithBidsResource } from '../../resources/job'
import { STATE } from '../../../database/entity/Job'
import { findUserBid } from '../../../domain/bid/findBid'

export { registerGetSingleJobController }

function registerGetSingleJobController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/jobs/:jobId',
      schema: getSingleJob(),
      handler: async (req, reply) => {
        const { jobId } = req.params
        const job = await selectSingleJob({ entityManager })({
          jobId,
        }).getOne()
        if (
          !job ||
          (job.authorId !== req.authorizedUserId && job.state === STATE.DRAFT)
        ) {
          return reply.status(404).send({
            errors: [
              {
                detail: 'Job not found',
                title: 'Job not found',
              },
            ],
          })
        }

        const isBidPlaced = await findUserBid({ entityManager })({
          authorId: req.authorizedUserId,
          jobId: job.id,
        })

        const isAuthorOrContractor =
          job.authorId == req.authorizedUserId ||
          job.contractorId == req.authorizedUserId

          console.log({job, isAuthorOrContractor})
        const isAuthor = job.authorId === req.authorizedUserId
        return reply.status(200).send({
          data: {
            ...(isAuthor
              ? buildJobWithBidsResource(job, !isAuthorOrContractor)
              : buildJobResource(job, !isAuthorOrContractor)),
            isBidPlaced: isBidPlaced ? true : false,
          },
        })
      },
    })
  }
}

function getSingleJob() {
  return {
    description: 'Get single job',
    summary: 'Get single job',
    tags: ['jobs'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        jobId: { type: 'string' },
      },
      required: ['jobId'],
    } as const),

    response: {
      200: {
        description: 'Job fetched successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [
                ref('Job'),
                {
                  type: 'object',
                  properties: {
                    isBidPlaced: { type: 'boolean' },
                  },
                },
              ],
            },
          },
          required: ['data'],
        } as const),
      },
      404: jsonApi.errorResponse('Job not found'),
      401: authorizedRoute.unauthorizedResponse(),
    } as const,
  }
}
