import type { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUser } from '../../../domain/user/findUser'
import { findCreatedJob } from '../../../domain/job/getJob'
import { findPostedBid } from '../../../domain/bid/findBid'
import { cancelBid } from '../../../domain/bid/updateBid'
import { BID_STATE } from '../../../database/entity/Bids'
import {
  FirebaseMessaging,
  sendNotification,
} from '../../../domain/Notification/sendNotification'
import { NOTIFICATION_TYPE } from '../../../database/entity/Notifications'
import { deleteBidNotifications } from '../../../domain/Notification/deleteNotifications'

export { registerCancelBidController }

function registerCancelBidController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager
    firebaseMessaging: FirebaseMessaging
  }) => {
    app.typedRoute({
      method: 'DELETE',
      url: '/bid/:jobId/:bidId',
      schema: createJobSchema(),
      handler: async (req, reply) => {
        const { jobId, bidId } = req.params
        const user = await findUser({ entityManager })(req.authorizedUserId)
        const job = await findCreatedJob({ entityManager })({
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
        const bid = await findPostedBid({ entityManager })({
          bidId,
          jobId,
          authorId: user.id,
        })
        if (!bid) {
          return reply
            .status(400)
            .send(
              errorMessage(
                `You haven't placed a bid on this job yet. Please try again`
              )
            )
        }
        if (bid.state === BID_STATE.ACCEPTED) {
          return reply
            .status(400)
            .send(
              errorMessage(
                `You can not cancel a bid that has already been accepted`
              )
            )
        }
        await cancelBid({ entityManager })({
          authorId: user.id,
          jobId,
          bidId,
        })

        await deleteBidNotifications({ entityManager })({
          bidId,
        })

        await sendNotification({ entityManager, firebaseMessaging })({
          type: NOTIFICATION_TYPE.BID_CANCELLED,
          actorId: bid.authorId,
          recipientId: job.authorId,
          jobId: job.id,
        })
        return reply.status(204).send()
      },
    })
  }
}

function createJobSchema() {
  return {
    summary: 'Cancel bid',
    description: 'Cancel bid',
    tags: ['bids'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        jobId: { type: 'string' },
        bidId: { type: 'string' },
      },
      required: ['jobId', 'bidId'],
    } as const),

    response: {
      204: jsonApi.emptyResponse('Bid cancelled successfully'),
      404: jsonApi.errorResponse('Job not found'),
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
