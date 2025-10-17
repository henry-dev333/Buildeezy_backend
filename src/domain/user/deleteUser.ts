import { EntityManager } from 'typeorm'
import { User } from '../../database/entity/User'

export function deleteUser({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (userId: number) => {
    const user = await entityManager.delete(User, { id: userId })
  }
}
