import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUser } from '../../../domain/user/findUser'
import { buildMilestoneResource } from '../../resources/milestone'
import {
  FirebaseMessaging,
  sendNotification,
} from '../../../domain/Notification/sendNotification'
import { NOTIFICATION_TYPE } from '../../../database/entity/Notifications'
import { findMilestoneWithState } from '../../../domain/milestone/findMilestone'
import { MILESTONE_STATE } from '../../../database/entity/Milestone'
import { payMilestone } from '../../../domain/milestone/payMilestone'
import { PAYMENT_AND_DISPUTE_STATE } from '../../../database/entity/PaymentAndDispute'
import { raiseDispute } from '../../../domain/milestone/raiseDispute'

export { registerRaiseDisputeController }

function registerRaiseDisputeController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager
    firebaseMessaging: FirebaseMessaging
  }) => {
    app.typedRoute({
      method: 'POST',
      url: '/milestone/:milestoneId/dispute',
      schema: raiseDisputeSchema(),
      handler: async (req, reply) => {
        try {
          const { type: _type, ...payload } = req.body.data
          const { milestoneId } = req.params

          const milestone = await findMilestoneWithState({ entityManager })({
            milestoneId,
            state: [
              MILESTONE_STATE.ACTIVE,
              MILESTONE_STATE.PAYMENT_REQUESTED,
              MILESTONE_STATE.PARTIAL,
              MILESTONE_STATE.DISPUTED,
            ],
          })

          if (!milestone) {
            return reply.status(404).send({
              errors: [
                {
                  detail: 'Milestone not found',
                  title: 'Milestone not found',
                },
              ],
            })
          }

          if (milestone.job.authorId === req.authorizedUserId) {
            return reply.status(401).send({
              errors: [
                {
                  title: 'You are not authorise to perform this action',
                  detail: 'You are not authorise to perform this action',
                },
              ],
            })
          }

          const updatedMilestone = await raiseDispute({ entityManager })({
            milestoneId: milestone.id,
            payandDisputedId: milestone.paymentAndDispute
              ? milestone.paymentAndDispute.id
              : null,
            payload,
          })

          await sendNotification({ entityManager, firebaseMessaging })({
            type: NOTIFICATION_TYPE.MILESTONE_IN_DISPUTE,
            actorId: req.authorizedUserId,
            recipientId: milestone.contractorId,
            jobId: milestone.jobId,
            milestoneId: milestone.id,
          })

          return reply.status(200).send({
            data: {
              ...buildMilestoneResource(updatedMilestone),
            },
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
          return reply.status(400).send({
            errors: [
              {
                detail: error.message || 'Something went wrong',
                title: error.message || 'Something went wrong',
              },
            ],
          })
        }
      },
    })
  }
}

function raiseDisputeSchema() {
  return {
    summary: 'Raise dispute against Milestone',
    description: 'Raise dispute against Milestone ',
    tags: ['milestone'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        milestoneId: { type: 'string' },
      },
      required: ['milestoneId'],
    } as const),

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type('raise_dispute'),
            sourceOfQuery: { type: 'string' },
            resolutionOptions: { type: 'string' },
            optionsDiscussed: { type: 'string' },
            compromiseAreas: { type: 'string' },
            nonCompromisableItems: { type: 'string' },
            rectificationProcedureAgreed: { type: 'string' },
            anyUnmovableDeadlines: { type: 'string' },
            statement: { type: 'string' },
            documents: {
              oneOf: [
                { type: 'array', items: { type: 'string' } },
                { type: 'null' },
              ],
            },
          },
          required: [
            'type',
            'sourceOfQuery',
            'resolutionOptions',
            'optionsDiscussed',
            'compromiseAreas',
            'nonCompromisableItems',
            'rectificationProcedureAgreed',
            'anyUnmovableDeadlines',
            'statement',
          ],
        } as const),
      },
      required: ['data'],
    } as const),

    response: {
      200: {
        description: 'Dispute created successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref('Milestone')],
            },
          },
          required: ['data'],
        } as const),
      },
      404: jsonApi.errorResponse('Milestone not found'),
      400: jsonApi.errorResponceWithDynamiceMessage(),
      401: jsonApi.errorResponse(
        'You are not authorise to perform this action'
      ),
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
