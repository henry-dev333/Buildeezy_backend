import { EntityManager } from 'typeorm'
import { STATUS, User } from '../../database/entity/User'
import { ReactivateRequest } from '../../database/entity/ReactivateRequest'

export function deactivateUser({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    userId,
  }: {
    userId: number
  }) => {
    // 1. Deactivate the user
    await entityManager.update(User, { id: userId }, { status: STATUS.DEACTIVETED })

    // 2. Create a reactivation request
    // const request = new ReactivateRequest()
    // request.userId = userId
    // request.reason = reason || 'Deactivation reason not specified'

    // await entityManager.save(ReactivateRequest, request)
  }
}
