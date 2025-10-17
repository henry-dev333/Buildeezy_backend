import { EntityManager } from 'typeorm'
import { Advertisement } from '../../database/entity/Advertisement'

export function deleteAd({ entityManager }: { entityManager: EntityManager }) {
  return async ({ authorId, adId }: { authorId: number; adId: string }) => {
    await entityManager.delete(Advertisement, { id: adId, authorId })
  }
}
