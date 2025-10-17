import { NOTIFICATION_TYPE } from '../../database/entity/Notifications'
import { AppSchemaValue } from '../../openapi'
import { jsonApi } from '../../utility/fastify-json-api-schema'
import { commonBidSchema } from './bid'
import { jobResourceSchema } from './job'
import { milestoneSchema } from './milestone'

export { notificationSchema, NotificationResource }

type NotificationResource = AppSchemaValue<
  ReturnType<typeof notificationSchema>
>

function resourceType<T extends NOTIFICATION_TYPE>(notificationType: T) {
  return `notification/${notificationType}` as const
}

function resourceTypeSchema<T extends NOTIFICATION_TYPE>(notificationType: T) {
  return {
    type: 'string',
    enum: [resourceType(notificationType)],
  } as const
}

function notificationSchema() {
  return jsonApi.object({
    properties: {
      type: {
        type: 'string',
      },
      id: { type: 'string' },
      createdAt: { type: 'string' },
      readAt: { type: 'string', nullable: true },
      recipient: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          avatar: { type: 'string' },
        },
      },
      actor: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          avatar: { type: 'string' },
        },
      },
      job: jobResourceSchema(),
      bid: commonBidSchema(),
      milestone: milestoneSchema(),
      fallbackMessage: {
        type: 'string',
      },
    },
    required: ['type', 'id', 'createdAt', 'recipient', 'actor'],
  } as const)
}

function jobUpdatedNotificationSchema() {
  return jsonApi.object({
    description: 'Job updated by author',
    properties: {
      type: resourceTypeSchema(NOTIFICATION_TYPE.JOB_UPDATED),
    },
    required: ['type'],
  } as const)
}

function bidAcceptedNotificationSchema() {
  return jsonApi.object({
    description: 'bid accepted by author',
    properties: {
      type: resourceTypeSchema(NOTIFICATION_TYPE.BID_ACCEPTED),
    },
    required: ['type'],
  } as const)
}

function bidPostedNotificationSchema() {
  return jsonApi.object({
    description: 'bid posted on job',
    properties: {
      type: resourceTypeSchema(NOTIFICATION_TYPE.BID_POSTED),
    },
    required: ['type'],
  } as const)
}

function bidRejectedNotificationSchema() {
  return jsonApi.object({
    description: 'bid rejected by author of the job',
    properties: {
      type: resourceTypeSchema(NOTIFICATION_TYPE.BID_REJECTED),
    },
    required: ['type'],
  } as const)
}
