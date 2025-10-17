import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import {
  FirebaseMessaging,
  sendNotification,
} from '../../../domain/Notification/sendNotification'
import { NOTIFICATION_TYPE } from '../../../database/entity/Notifications'
import { findPostedBid } from '../../../domain/bid/findBid'
import { BID_STATE } from '../../../database/entity/Bids'
import { updateBid } from '../../../domain/bid/updateBid'
import { buildBidResource } from '../../resources/bid'

export { registerUpdateBidController }

function registerUpdateBidController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager
    firebaseMessaging: FirebaseMessaging
  }) => {
    app.typedRoute({
      method: 'PUT',
      url: '/user/bid/:jobId/:bidId',
      schema: updateJobSchema(),
      handler: async (req, reply) => {
        const { bidId, jobId } = req.params
        const { type: _type, ...payload } = req.body.data
        const bid = await findPostedBid({ entityManager })({
          bidId,
          jobId,
          authorId: req.authorizedUserId,
        })
        if (!bid) {
          return reply.status(404).send({
            errors: [
              {
                detail: 'Bid not found',
                title: 'Bid not found',
              },
            ],
          })
        }
        if (
          bid.state === BID_STATE.ACCEPTED ||
          bid.state === BID_STATE.REJECTED
        ) {
          return reply
            .status(400)
            .send(
              errorMessage(
                `You cannot update a bid that has already been ${bid.state}`
              )
            )
        }
        const updatedBid = await updateBid({ entityManager })({
          userId: req.authorizedUserId,
          bidId,
          jobId,
          payload,
        })
        await sendNotification({ entityManager, firebaseMessaging })({
          type: NOTIFICATION_TYPE.BID_UPDATED,
          actorId: updatedBid.authorId,
          recipientId: bid.job.authorId,
          bidId,
          jobId,
        })
        return reply.status(200).send({
          data: {
            ...buildBidResource(updatedBid, true),
          },
        })
      },
    })
  }
}

function updateJobSchema() {
  return {
    summary: 'Update bid',
    description: 'Update bid with the provided details',
    tags: ['bids'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        bidId: { type: 'string' },
        jobId: { type: 'string' },
      },
      required: ['bidId', 'jobId'],
    } as const),

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type('update_bid'),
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
      200: {
        description: 'Bid Updated successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref('Bid')],
            },
          },
          required: ['data'],
        } as const),
      },
      404: jsonApi.errorResponse('Bid not found'),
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
