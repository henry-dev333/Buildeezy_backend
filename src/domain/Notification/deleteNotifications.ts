import { EntityManager } from 'typeorm'
import { Notification } from '../../database/entity/Notifications'

export function deleteJobNotifications({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ jobId }: { jobId: string }) => {
    await entityManager.delete(Notification, { jobId })
  }
}

export function deleteBidNotifications({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ bidId }: { bidId: string }) => {
    await entityManager.delete(Notification, { bidId })
  }
}
