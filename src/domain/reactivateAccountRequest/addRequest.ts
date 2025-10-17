import { EntityManager } from 'typeorm'
import { ReactivateRequest } from '../../database/entity/ReactivateRequest'
import { User } from '../../database/entity/User'

export function addReactiveAccountRequest({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ user, reason }: { user: User; reason: string }) => {
    await entityManager.save(ReactivateRequest, {
      userId: user.id,
      user,
      reason,
    })
  }
}
