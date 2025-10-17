import { EntityManager } from 'typeorm'
import { PastClients } from '../../database/entity/PastClients'

export function deletePastClient({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ clientId, userId }: { clientId: number; userId: number }) => {
    return await entityManager.delete(PastClients, { id: clientId, userId })
  }
}
