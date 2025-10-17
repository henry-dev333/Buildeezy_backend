import type { EntityManager } from 'typeorm'
import { MILESTONE_STATE } from '../../../database/entity/Milestone'
import { deleteMilestone } from '../../../domain/milestone/deleteMilestone'
import { findMilestone } from '../../../domain/milestone/findMilestone'
import { AppFastifyInstance } from '../../../openapi'
import { sendWhatsAppAlert } from '../../../services/messageBird'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

export { registerDeleteMilestoneController }

function registerDeleteMilestoneController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'DELETE',
      url: '/milestone/:jobId/:milestoneId',
      schema: acceptOrRejectSchema(),
      handler: async (req, reply) => {
        const { milestoneId, jobId } = req.params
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

        if (milestone.job.authorId !== req.authorizedUserId) {
          return reply.status(401).send({
            errors: [
              {
                title: 'You are not authorise to perform this action',
                detail: 'You are not authorise to perform this action',
              },
            ],
          })
        }

        if (
          milestone.state in
          [
            MILESTONE_STATE.PENDING,
            MILESTONE_STATE.REJECTED,
            MILESTONE_STATE.ACCEPTED,
          ]
        ) {
          return reply
            .status(400)
            .send(
              errorMessage(
                `You cannot accept milestone as it in ${milestone.state} state.`
              )
            )
        }

        const updatedMilestone = await deleteMilestone({
          entityManager,
        })({
          jobId,
          milestoneId,
        })

        // Send WhatsApp Notification to bidder
        await sendWhatsAppAlert(
          {
            phoneNumber: milestone.contractor.phoneNumber,
            template: "DELETE_MILESTONE",
            receiverName: `${milestone.contractor.firstName} ${milestone.contractor.lastName || ""}`.trim(), // receiver_name
            appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/my-contracts/view/${milestone.job.id}` // app_link
          }
        )

        return reply.status(200).send()
      },
    })
  }
}

function acceptOrRejectSchema() {
  return {
    summary: 'Delete milestone',
    description: 'Delete milestone',
    tags: ['milestone'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        milestoneId: { type: 'string' },
        jobId: { type: 'string' },
      },
      required: ['milestoneId', 'jobId'],
    } as const),

    response: {
      200: jsonApi.emptyResponse('Milestone deleted successfully'),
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
