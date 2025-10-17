import { EntityManager } from 'typeorm'
import { CreateAdArgs } from './createAd'
import { Advertisement } from '../../database/entity/Advertisement'
import { findOneOrFailCreatedAd } from './findAd'

export function updateAd({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    adId,
    payload,
  }: {
    userId: number
    adId: string
    payload: CreateAdArgs
  }) => {
    await entityManager.update(
      Advertisement,
      { authorId: userId, id: adId },
      {
        ...payload,
      }
    )
    const updatedAd = await findOneOrFailCreatedAd({ entityManager })({
      userId,
      adId,
    })
    return updatedAd
  }
}
