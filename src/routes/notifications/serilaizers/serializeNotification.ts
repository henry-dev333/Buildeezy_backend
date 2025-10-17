import {
  Notification,
  NOTIFICATION_TYPE,
} from '../../../database/entity/Notifications'
import { buildNotificationMessage } from '../../../domain/Notification/sendNotification'
import { buildBidResource, commonBidSchema } from '../../resources/bid'
import { buildJobResource } from '../../resources/job'
import { buildMilestoneResource } from '../../resources/milestone'
import { NotificationResource } from '../../resources/notification'
import { buildContentUrl } from '../../resources/urls'
import { buildJobUserResource } from '../../resources/UserResource'
import { NotificationLoaders } from './notification.serilaizer'

export { serializeNotification }

interface NotificationAllLoaders {
  userLoader: NotificationLoaders['userLoader']
  jobLoader: NotificationLoaders['jobLoader']
  bidLoader: NotificationLoaders['bidLoader']
  milestoneLoader: NotificationLoaders['milestoneLoader']
}

function serializeNotification({
  userLoader,
  jobLoader,
  bidLoader,
  milestoneLoader,
}: NotificationAllLoaders) {
  return async ({
    notification,
  }: {
    notification: Notification
  }): Promise<NotificationResource> => {
    const { actorId, jobId, bidId, recipientId, milestoneId, type } =
      notification
    const masked = [
      NOTIFICATION_TYPE.BID_ACCEPTED,
      NOTIFICATION_TYPE.JOB_COMPLETED,
    ].includes(type)
      ? false
      : true

    const [actor, recipeint, job, bid, milestone] = await Promise.all([
      actorId ? userLoader.load(actorId) : null,
      recipientId ? userLoader.load(recipientId) : null,
      jobId ? jobLoader.load(jobId) : null,
      bidId ? bidLoader.load(bidId) : null,
      milestoneId ? milestoneLoader.load(milestoneId) : null,
    ])

     const actorName = actor
      ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() || 'Unknown'
      : 'Unknown'

    const recipientName = actor
      ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() ||
        'Unknown'
      : 'Unknown'
      const actorAvatarKey = actor?.avatar || 'default.png'
    const { body } = buildNotificationMessage({
      actorName,
      recipientName,
      type,
    imageUrl: buildContentUrl({ key: actorAvatarKey }),
      title: job ? job.title : 'job',
      messageContent: notification.messageContent,
    })

    return {
      type: `notification/${type}` as const,
      id: notification.id,
      createdAt: notification.createdAt.toISOString(),
      readAt: notification.readAt ? notification.readAt.toISOString() : null,
      actor: actor ? buildJobUserResource(actor, masked) : null,
      recipient: recipeint ? buildJobUserResource(recipeint, masked) : null,
      fallbackMessage: body.fallback,
      bid: bid ? buildBidResource(bid, true) : null,
      job: job ? buildJobResource(job, masked) : null,
      milestone: milestone ? buildMilestoneResource(milestone) : null,
    }
  }
}
