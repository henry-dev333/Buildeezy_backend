import { EntityManager } from 'typeorm'
import { UserVeriffSessions } from '../../database/entity/UserVeriffSessions'
export { findCurrentVeriffSession }

function findCurrentVeriffSession({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ userId, status }: { userId: number; status: string[] }) => {
    const user = await entityManager
      .createQueryBuilder(UserVeriffSessions, 'userVeriffSessions')
      .where('userVeriffSessions.userId = :userId', { userId })
      .andWhere('userVeriffSessions.status IN (:...status)', {
        status,
      })
      .orderBy('userVeriffSessions.createdAt', 'DESC')
      .getOne()

    return user
  }
}
