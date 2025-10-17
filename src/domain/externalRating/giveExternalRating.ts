import { EntityManager } from 'typeorm'
import { Rating } from '../../database/entity/Rating'
import { ExternalRating } from '../../database/entity/externalRating'

export type ExternalRatingArgs = {
  quality: number
  qualityReason?: string
  timelineMeeetings: number
  timelineMeeetingsReason?: string
  costing: number
  costingReason?: string
  experince: number
  experinceReason?: string
  likes: string
  dislikes: string
  startDate?: Date
  endDate?: Date
  cost?: string
  services?: string[]
}
export function giveExternalRating({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    userId,
    payload,
  }: {
    userId: number
    payload: ExternalRatingArgs
  }) => {
    const newRating = entityManager.create(ExternalRating, {
      authorId: userId,
      ...payload,
    })
    return await entityManager.save(newRating)
  }
}
