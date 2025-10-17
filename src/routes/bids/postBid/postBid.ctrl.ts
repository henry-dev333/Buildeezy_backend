import type { EntityManager } from 'typeorm'
import { NOTIFICATION_TYPE } from '../../../database/entity/Notifications'
import { findUserBid } from '../../../domain/bid/findBid'
import { postBidOnJob } from '../../../domain/bid/postBid'
import {
  findCreatedJobWithState
} from '../../../domain/job/getJob'
import {
  FirebaseMessaging,
  sendNotification,
} from '../../../domain/Notification/sendNotification'
import { findUser } from '../../../domain/user/findUser'
import { AppFastifyInstance } from '../../../openapi'
import { sendWhatsAppAlert } from '../../../services/messageBird'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

export { registerPostBidController }

function registerPostBidController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager
    firebaseMessaging: FirebaseMessaging
  }) => {
    app.typedRoute({
      method: 'POST',
      url: '/bid/:jobId',
      schema: createJobSchema(),
      handler: async (req, reply) => {
        const { type: _type, ...payload } = req.body.data
        const { jobId } = req.params
        const user = await findUser({ entityManager })(req.authorizedUserId)
        const job = await findCreatedJobWithState({ entityManager })({
          jobId,
          state: ['active' , 'filled']
        }).getOne()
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
        if (job.authorId === user.id) {
          return reply
            .status(400)
            .send(errorMessage('You cannot bid on a job that you posted'))
        }
        const bidExists = await findUserBid({ entityManager })({
          authorId: user.id,
          jobId: job.id,
        })
        if (bidExists) {
          return reply.status(400).send(errorMessage('You already have a bid'))
        }
        const bid = await postBidOnJob({ entityManager })({
          userId: user.id,
          jobId: job.id,
          payload,
        })
        console.log("🚀 ~ handler: ~ bid:", bid);
        await sendNotification({ entityManager, firebaseMessaging })({
          type: NOTIFICATION_TYPE.BID_POSTED,
          actorId: bid.authorId,
          recipientId: job.authorId,
          jobId: job.id,
          bidId: bid.id,
        })
        console.log("🚀 ~ handler: ~ job:", job);

        // Send Whatsapp Notification to job author
        const author = await findUser({ entityManager })(job.authorId)

        await sendWhatsAppAlert(
          {
            phoneNumber: author.phoneNumber,
            template: "ADD_BID",
            receiverName: `${user.firstName} ${user.lastName || ""}`.trim(), // receiver_name
            appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/active-jobs/view/${jobId}` // app_link
          }
        )

        return reply.status(204).send()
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
      },
      required: ['jobId'],
    } as const),

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type('post_bid'),
            amount: { type: 'string' },
            description: { type: 'string' },
            documents: {
              oneOf: [
                { type: 'array', items: { type: 'string' } },
                { type: 'null' },
              ],
            },
          },
          required: ['type'],
        }),
      },
      required: ['data'],
    }),

    response: {
      204: jsonApi.emptyResponse('Bid posted successfully'),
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
