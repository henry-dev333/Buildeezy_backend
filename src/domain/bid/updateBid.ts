import { EntityManager } from 'typeorm'
import { Bid, BID_STATE } from '../../database/entity/Bids'
import { Job, STATE } from '../../database/entity/Job'
import { PostBidArgs } from './postBid'
import { findOneOrFailBid } from './findBid'

export function cancelBid({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    authorId,
    jobId,
    bidId,
  }: {
    authorId: number
    jobId: string
    bidId: string
  }) => {
    await entityManager.delete(Bid, { id: bidId, authorId, jobId })
  }
}

export function rejectBid({ entityManager }: { entityManager: EntityManager }) {
  return async ({ jobId, bidId }: { bidId: string; jobId: string }) => {
    await entityManager.update(
      Bid,
      { id: bidId, jobId },
      {
        state: BID_STATE.REJECTED,
        rejectedAt: new Date(),
      }
    )
  }
}

export function acceptBid({ entityManager }: { entityManager: EntityManager }) {
  return async ({ jobId, bid }: { jobId: string; bid: Bid }) => {
    await Promise.all([
      await entityManager.update(
        Bid,
        { id: bid.id, jobId },
        {
          state: BID_STATE.ACCEPTED,
          acceptedAt: new Date(),
        }
      ),
      await entityManager.update(
        Job,
        { id: jobId },
        {
          state: STATE.FILLED,
          contractorId: bid.authorId, // remove later
        }
      ),
    ])
  }
}

export function updateBid({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    jobId,
    bidId,
    payload,
  }: {
    userId: number
    jobId: string
    bidId: string
    payload: PostBidArgs
  }) => {
    await entityManager.update(
      Bid,
      { authorId: userId, id: bidId, jobId },
      payload
    )
    const updatedBid = await findOneOrFailBid({ entityManager })({
      bidId,
    })
    return updatedBid
  }
}
