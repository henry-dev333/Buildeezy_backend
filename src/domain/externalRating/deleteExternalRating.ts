import { EntityManager } from 'typeorm'
import { ExternalRating } from '../../database/entity/externalRating'

export function deleteExternalRating({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (id: number) => {
    await entityManager.delete(ExternalRating, { id })
  }
}
