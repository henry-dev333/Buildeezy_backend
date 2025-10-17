import { EntityManager } from 'typeorm'
import { ReactivateRequest } from '../../database/entity/ReactivateRequest'

export function getReactiveAccountRequest({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ userId }: { userId: number }) => {
    return await entityManager.findOne(ReactivateRequest, {
      where: { userId },
    })
  }
}
