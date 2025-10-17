import { EntityManager } from 'typeorm'
import { Notification } from '../../database/entity/Notifications'

export function selectMyNotifications({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({
    page,
    pageSize,
    recipientId,
    viewed,
  }: {
    page: number
    pageSize: number
    recipientId: number
    viewed: boolean
  }) => {
    const query = entityManager
      .createQueryBuilder(Notification, 'notification')
      .where('notification.recipientId = :recipientId', {
        recipientId,
      })
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .orderBy({ 'notification.createdAt': 'DESC' })

    if (viewed) {
      query.andWhere('notification.readAt is NOT NULL')
    }
    if (viewed == false) {
      query.andWhere('notification.readAt is NULL')
    }
    return query
  }
}

export function unreadCount({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({ recipientId }: { recipientId: number }) => {
    return entityManager
      .createQueryBuilder(Notification, 'notification')
      .where('notification.recipientId = :recipientId', {
        recipientId,
      })
      .andWhere('notification.readAt is null')
      .getCount()
  }
}
