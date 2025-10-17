import { EntityManager } from 'typeorm'
import { Notification } from '../../database/entity/Notifications'
export { readNotification }

function readNotification({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    recipientId,
    notificationId,
  }: {
    recipientId: number
    notificationId: string
  }) => {
    const { affected } = await entityManager.update(
      Notification,
      { id: notificationId, recipientId },
      { readAt: new Date() }
    )

    return affected === 1
  }
}
