import { EntityManager } from 'typeorm'
import { ExternalRating } from '../../database/entity/externalRating'

export function findExternalRating({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ email }: { email: string }) => {
    const ExternaleRatingRepo = entityManager.getRepository(ExternalRating)
    const ratings = await ExternaleRatingRepo.find({
      where: { email },
    })
    return ratings
  }
}
