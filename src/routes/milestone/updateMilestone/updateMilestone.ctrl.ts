import type { EntityManager } from 'typeorm'
import { MILESTONE_STATE } from '../../../database/entity/Milestone'
import { NOTIFICATION_TYPE } from '../../../database/entity/Notifications'
import { findAcceptedBidOnJobWithJobId } from '../../../domain/bid/findBid'
import { findMilestone } from '../../../domain/milestone/findMilestone'
import { updateMilestone } from '../../../domain/milestone/updateMilestone'
import {
  FirebaseMessaging,
  sendNotification,
} from '../../../domain/Notification/sendNotification'
import { AppFastifyInstance, ref } from '../../../openapi'
import { sendWhatsAppAlert } from '../../../services/messageBird'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { buildMilestoneResource } from '../../resources/milestone'

export { registerUpdateMilestoneController }

function registerUpdateMilestoneController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager
    firebaseMessaging: FirebaseMessaging
  }) => {
    app.typedRoute({
      method: 'PUT',
      url: '/milestone/:jobId/:milestoneId',
      schema: updateJobSchema(),
      handler: async (req, reply) => {
        try {
          const { milestoneId, jobId } = req.params
          const { type: _type, ...payload } = req.body.data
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
          if (
            payload.state &&
            [
              MILESTONE_STATE.ACTIVE,
              MILESTONE_STATE.PENDING,
              MILESTONE_STATE.COMPLETED,
              MILESTONE_STATE.DISPUTED,
              MILESTONE_STATE.PARTIAL,
            ].includes(milestone.state)
          ) {
            return reply
              .status(400)
              .send(
                errorMessage(
                  `You cannot update a milestone that is in ${milestone.state} state`
                )
              )
          }

          const bid = await findAcceptedBidOnJobWithJobId({ entityManager })({
            jobId,
          })

          // Handle documents appending logic
          let finalPayload = payload
          if (payload.documents) {
            const existingDocuments = milestone.documents || []
            const newDocuments = Array.isArray(payload.documents) ? payload.documents : [payload.documents]
            
            // Append new documents to existing ones, avoiding duplicates
            const allDocuments = [...existingDocuments]
            newDocuments.forEach(doc => {
              if (!allDocuments.includes(doc)) {
                allDocuments.push(doc)
              }
            })
            
            finalPayload = {
              ...payload,
              documents: allDocuments
            } as typeof payload & { documents: string[] }
          }

          const updatedMilestone = await updateMilestone({ entityManager })({
            jobId,
            milestoneId,
            payload:
              milestone.state === MILESTONE_STATE.REJECTED
                ? { ...finalPayload, state: MILESTONE_STATE.PENDING }
                : finalPayload,
          })

          await sendNotification({ entityManager, firebaseMessaging })({
            type: NOTIFICATION_TYPE.MILESTONE_UPDATED,
            actorId: req.authorizedUserId,
            recipientId: bid.authorId,
            jobId,
            milestoneId: milestone.id,
          })

          // send whatsapp notification to contractor
          await sendWhatsAppAlert(
            {
              phoneNumber: bid.job.contractor.phoneNumber,
              template: "UPDATE_MILESTONE",
              receiverName: `${bid.author.firstName} ${bid.author.lastName || ""}`.trim(), // receiver_name
              appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/my-contracts/view/${jobId}` // app_link
            }
          )

          return reply.status(200).send({
            data: {
              ...buildMilestoneResource(updatedMilestone),
            },
          })
        } catch (error) {
          console.error('🚀 ~ handler: ~ error:', error)
        }
      },
    })

    // Add new endpoint for deleting specific documents
    app.typedRoute({
      method: 'DELETE',
      url: '/milestone/:jobId/:milestoneId/document',
      schema: deleteDocumentSchema(),
      handler: async (req, reply) => {
        try {
          const { milestoneId, jobId } = req.params
          const { documentPath } = req.body
          
          console.log('Delete request:', { milestoneId, jobId, documentPath })
          
          const milestone = await findMilestone({ entityManager })({
            jobId,
            milestoneId,
          })

          if (!milestone) {
            return reply.status(404).send({
              errors: [{ detail: 'Milestone not found', title: 'Milestone not found' }],
            })
          }

          console.log('Current documents:', milestone.documents)

          // Remove the specific document from the array
          const existingDocuments = milestone.documents || []
          const updatedDocuments = existingDocuments.filter(doc => doc !== documentPath)

          console.log('Updated documents:', updatedDocuments)

          const updatedMilestone = await updateMilestone({ entityManager })({
            jobId,
            milestoneId,
            payload: { documents: updatedDocuments },
          })

          console.log('Milestone updated successfully')

          return reply.status(200).send({
            data: {
              ...buildMilestoneResource(updatedMilestone),
            },
          })
        } catch (error) {
          console.error('🚀 ~ delete document error:', error)
          return reply.status(500).send({
            errors: [{ detail: 'Internal server error', title: 'Error deleting document' }],
          })
        }
      },
    })
  }
}

function updateJobSchema() {
  return {
    summary: 'Update milestone',
    description: 'Update milestone with the provided details',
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

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type('update_milestone'),
            title: { type: 'string' },
            description: { type: 'string' },
            amount: { type: 'string' },
            dueDate: { type: 'string' },
            state: {
              type: 'string',
              enum: [MILESTONE_STATE.ACTIVE],
            },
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
    } as const,
  }
}

function deleteDocumentSchema() {
  return {
    summary: 'Delete specific document from milestone',
    description: 'Remove a specific document from milestone documents array',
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

    body: jsonApi.object({
      properties: {
        documentPath: { type: 'string' },
      },
      required: ['documentPath'],
    }),

    response: {
      200: {
        description: 'Document deleted successfully',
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
      500: jsonApi.errorResponse('Internal server error'),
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