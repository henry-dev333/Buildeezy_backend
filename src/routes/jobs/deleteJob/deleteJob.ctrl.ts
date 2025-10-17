import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUserCreatedJob } from '../../../domain/job/getJob'
import { deleteJob } from '../../../domain/job/deleteJob'
import { deleteJobNotifications } from '../../../domain/Notification/deleteNotifications'
import {
  FirebaseMessaging,
  sendNotification,
} from '../../../domain/Notification/sendNotification'
import { findJobsBid } from '../../../domain/bid/findBid'
import { NOTIFICATION_TYPE } from '../../../database/entity/Notifications'

export { registerDeleteJobController }

function registerDeleteJobController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager
    firebaseMessaging: FirebaseMessaging
  }) => {
    app.typedRoute({
      method: 'DELETE',
      url: '/user/job/:jobId',
      schema: deleteJobSchema(),
      handler: async (req, reply) => {
        const { jobId } = req.params
        const job = await findUserCreatedJob({ entityManager })({
          userId: req.authorizedUserId,
          jobId,
        })
        if (!job) {
          return reply.status(404).send({
            errors: [
              {
                detail: 'Job not found',
                title: 'Job not found',
              },
            ],
          })
        }
        const bids = await findJobsBid({ entityManager })({
          jobId,
        })

        await deleteJob({ entityManager })({
          authorId: req.authorizedUserId,
          jobId,
        })

        await deleteJobNotifications({ entityManager })({
          jobId,
        })

        if (bids.length) {
          Promise.all(
            bids.map(async (bid) => {
              await sendNotification({ entityManager, firebaseMessaging })({
                type: NOTIFICATION_TYPE.JOB_DELETED,
                actorId: job.authorId,
                recipientId: bid.authorId,
              })
            })
          )
        }

        return reply.status(204).send()
      },
    })
  }
}

function deleteJobSchema() {
  return {
    summary: 'Delete job',
    description: 'Delete job with the provided details',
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
      204: jsonApi.emptyResponse('Job deleted successfully'),
      404: jsonApi.errorResponse('Job not found'),
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}
