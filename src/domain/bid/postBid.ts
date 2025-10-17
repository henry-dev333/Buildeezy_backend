import { EntityManager } from 'typeorm'
import { Bid } from '../../database/entity/Bids'
export type PostBidArgs = {
  description?: string
  amount?: string
  documents?: string[]
}

export function postBidOnJob({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    userId,
    payload,
    jobId,
  }: {
    userId: number
    jobId: string
    payload: PostBidArgs
  }) => {
    return await entityManager.save(Bid, {
      authorId: userId,
      jobId,
      ...payload,
    })
  }
}
