import { EntityManager } from 'typeorm'
import { STATUS, User } from '../../database/entity/User'
import { ReactivateRequest } from '../../database/entity/ReactivateRequest'

export function activateUser({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    userId,
    isVerified,
  }: {
    userId: number
    isVerified: boolean
  }) => {
    // 1. Update the user's status
    await entityManager.update(
      User,
      { id: userId },
      { status: isVerified ? STATUS.VERIFIED : STATUS.UNVERIFIED }
    )

    // 2. Delete associated reactivate request(s) for the user
    await entityManager.delete(ReactivateRequest, { userId })
  }
}
