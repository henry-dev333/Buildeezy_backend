import type { EntityManager } from 'typeorm'
import { MILESTONE_STATE } from '../../../database/entity/Milestone'
import { NOTIFICATION_TYPE } from '../../../database/entity/Notifications'
import { findMilestone } from '../../../domain/milestone/findMilestone'
import { acceptOrRejectMilestone } from '../../../domain/milestone/updateMilestone'
import {
  FirebaseMessaging,
  sendNotification,
} from '../../../domain/Notification/sendNotification'
import { AppFastifyInstance, ref } from '../../../openapi'
import { sendWhatsAppAlert } from '../../../services/messageBird'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { buildMilestoneResource } from '../../resources/milestone'

export { registerAcceptOrRejectMilestoneController }

function registerAcceptOrRejectMilestoneController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager
    firebaseMessaging: FirebaseMessaging
  }) => {
    app.typedRoute({
      method: 'PUT',
      url: '/milestone/:jobId/:milestoneId/:state',
      schema: acceptOrRejectSchema(),
      handler: async (req, reply) => {
        try {
          const { milestoneId, jobId, state } = req.params
          const milestone = await findMilestone({ entityManager })({
            jobId,
            milestoneId,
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

          if (milestone.contractorId !== req.authorizedUserId) {
            return reply.status(401).send({
              errors: [
                {
                  title: 'You are not authorise to perform this action',
                  detail: 'You are not authorise to perform this action',
                },
              ],
            })
          }

          if (milestone.state !== MILESTONE_STATE.PENDING) {
            return reply
              .status(400)
              .send(
                errorMessage(
                  `You cannot accept milestone as it in ${milestone.state} state.`
                )
              )
          }

          const updatedMilestone = await acceptOrRejectMilestone({
            entityManager,
          })({
            jobId,
            milestoneId,
            state,
          })

          await sendNotification({ entityManager, firebaseMessaging })({
            type:
              state === MILESTONE_STATE.ACCEPTED
                ? NOTIFICATION_TYPE.MILESTONE_ACCEPTED
                : NOTIFICATION_TYPE.MILESTONE_REJECTED,
            actorId: req.authorizedUserId,
            recipientId: milestone.job.authorId,
            jobId,
            milestoneId: milestone.id,
          })

          if(state === MILESTONE_STATE.ACCEPTED) {
          // send alert to job author
          await sendWhatsAppAlert(
            {
              phoneNumber: milestone.job.author.phoneNumber,
              template: "ACCEPT_MILESTONE",
              receiverName: `${milestone.job.author.firstName} ${milestone.job.author.lastName || ""}`.trim(), // receiver_name
              appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/my-contracts/view/${jobId}` // app_link
            }
            )
          } else if(state === MILESTONE_STATE.REJECTED) {
            // send alert to job author
            await sendWhatsAppAlert(
              {
                phoneNumber: milestone.job.author.phoneNumber,
                template: "REJECT_MILESTONE",
                receiverName: `${milestone.job.author.firstName} ${milestone.job.author.lastName || ""}`.trim(), // receiver_name
                appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/my-contracts/view/${jobId}` // app_link
              }
            )
          }

          return reply.status(200).send({
            data: {
              ...buildMilestoneResource(updatedMilestone),
            },
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
          return reply
            .status(400)
            .send(
              errorMessage(
                `Something went wrong while accepting or rejecting milestone.`
              )
            )
        }
      },
    })
  }
}

function acceptOrRejectSchema() {
  return {
    summary: 'Accept or reject milestone',
    description: 'Accept or reject milestone',
    tags: ['milestone'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        milestoneId: { type: 'string' },
        jobId: { type: 'string' },
        state: {
          type: 'string',
          enum: [MILESTONE_STATE.ACCEPTED, MILESTONE_STATE.REJECTED],
        },
      },
      required: ['milestoneId', 'jobId', 'state'],
    } as const),

    response: {
      200: {
        description: 'Milestone Updated successfully',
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
