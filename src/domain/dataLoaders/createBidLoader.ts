import DataLoader from 'dataloader'
import { EntityManager, In } from 'typeorm'
import { Bid } from '../../database/entity/Bids'
export { createBidLoader }

function createBidLoader({ entityManager }: { entityManager: EntityManager }) {
  return new DataLoader(
    async (bidIds: readonly string[]) => {
      const bids = await entityManager.find(Bid, {
        where: { id: In(bidIds as string[]) },
        relations: { author: true },
      })
      const bidByid = new Map(bids.map((bid) => [bid.id, bid]))

      return bidIds.map((bidId) => {
        const bid = bidByid.get(bidId)

        if (!bid) {
          throw new Error(`Failed to load bid with id ${bidId}`)
        }

        return bid
      })
    },
    { maxBatchSize: 100 }
  )
}
