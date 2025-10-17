import { EntityManager } from 'typeorm'
import { PastClients } from '../../database/entity/PastClients'

export function getPastClient({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ clientId, userId }: { clientId: number; userId: number }) => {
    return await entityManager.findOne(PastClients, {
      where: { id: clientId, userId },
    })
  }
}
