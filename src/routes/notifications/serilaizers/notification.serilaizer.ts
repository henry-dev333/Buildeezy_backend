import { EntityManager } from 'typeorm'
import { createUserLoader } from '../../../domain/dataLoaders/createUserLoader'
import { createJobLoader } from '../../../domain/dataLoaders/createJobLoader'
import { createBidLoader } from '../../../domain/dataLoaders/createBidLoader'
import { NotificationResource } from '../../resources/notification'
import { serializeNotification } from './serializeNotification'
import { Notification } from '../../../database/entity/Notifications'
import { createMilestoneLoader } from '../../../domain/dataLoaders/createMilestoneLoader'
export { NotificationLoaders, createNotificationSerializer }

type NotificationLoaders = {
  userLoader: ReturnType<typeof createUserLoader>
  jobLoader: ReturnType<typeof createJobLoader>
  bidLoader: ReturnType<typeof createBidLoader>
  milestoneLoader: ReturnType<typeof createMilestoneLoader>
}

function createNotificationSerializer({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  const loaders: NotificationLoaders = {
    userLoader: createUserLoader({ entityManager }),
    jobLoader: createJobLoader({ entityManager }),
    bidLoader: createBidLoader({ entityManager }),
    milestoneLoader: createMilestoneLoader({ entityManager }),
  }

  return async (
    notifications: Notification[]
  ): Promise<NotificationResource[]> => {
    const allNotifications = await Promise.all(
      notifications.map(async (notification) => {
        return await serializeNotification({ ...loaders })({ notification })
      })
    )

    return allNotifications
  }
}
