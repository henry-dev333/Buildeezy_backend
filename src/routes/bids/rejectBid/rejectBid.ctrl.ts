import type { EntityManager } from 'typeorm'
import { BID_STATE } from '../../../database/entity/Bids'
import { NOTIFICATION_TYPE } from '../../../database/entity/Notifications'
import {
  findOneOrFailBid,
  findPostedBidWithoutAuthor,
} from '../../../domain/bid/findBid'
import { rejectBid } from '../../../domain/bid/updateBid'
import { findUserCreatedJob } from '../../../domain/job/getJob'
import {
  FirebaseMessaging,
  sendNotification,
} from '../../../domain/Notification/sendNotification'
import { findUser } from '../../../domain/user/findUser'
import { AppFastifyInstance, ref } from '../../../openapi'
import { sendWhatsAppAlert } from '../../../services/messageBird'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { buildBidResource } from '../../resources/bid'

export { registerRejectBidController }

function registerRejectBidController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager
    firebaseMessaging: FirebaseMessaging
  }) => {
    app.typedRoute({
      method: 'PUT',
      url: '/bid/:jobId/:bidId/reject',
      schema: createJobSchema(),
      handler: async (req, reply) => {
        const { jobId, bidId } = req.params
        const user = await findUser({ entityManager })(req.authorizedUserId)
        const job = await findUserCreatedJob({ entityManager })({
          jobId,
          userId: user.id,
        })
        if (!job) {
          return reply.status(400).send(errorMessage(`Job not found`))
        }
        const bid = await findPostedBidWithoutAuthor({ entityManager })({
          bidId,
          jobId,
        })
        if (!bid) {
          return reply.status(400).send(errorMessage(`Bid not found`))
        }
        if (bid.state === BID_STATE.ACCEPTED) {
          return reply
            .status(400)
            .send(
              errorMessage(
                `You can not reject a bid that has already been accepted`
              )
            )
        }
        await rejectBid({ entityManager })({ bidId, jobId })
        await sendNotification({ entityManager, firebaseMessaging })({
          type: NOTIFICATION_TYPE.BID_REJECTED,
          actorId: user.id,
          recipientId: bid.authorId,
          jobId: bid.jobId,
          bidId: bid.id,
        })
        const bidDetails = await findOneOrFailBid({ entityManager })({
          bidId,
        })

        //send whatsapp notification to professional
        const bidder = await findUser({ entityManager })(bid.authorId)
        

        await sendWhatsAppAlert(
          {
            phoneNumber: bidder.phoneNumber,
            template: "REJECT_BID",
            receiverName: `${bidder.firstName} ${bidder.lastName || ""}`.trim(),
            appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/all-jobs/view/${jobId}` // app_link
          }
        );

        return reply.status(200).send({
          data: {
            ...buildBidResource(bidDetails, true),
          },
        })
      },
    })
  }
}

function createJobSchema() {
  return {
    summary: 'Post an bid',
    description: 'Post an bid ',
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
      200: {
        description: 'Bid rejected successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref('Bid')],
            },
          },
          required: ['data'],
        } as const),
      },
      404: jsonApi.errorResponceWithDynamiceMessage(),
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
