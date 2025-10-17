import { EntityManager } from 'typeorm'
import { STATUS, User } from '../../database/entity/User'

export function banUser({ entityManager }: { entityManager: EntityManager }) {
  return async (userId: number) => {
    await entityManager.update(User, { id: userId }, { status: STATUS.BANNED })
  }
}
