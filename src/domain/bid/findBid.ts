import { EntityManager } from 'typeorm'
import { Bid, BID_STATE } from '../../database/entity/Bids'

export function findPostedBid({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    jobId,
    bidId,
    authorId,
  }: {
    jobId: string
    bidId: string
    authorId: number
  }) => {
    const BidRepo = entityManager.getRepository(Bid)
    const bid = await BidRepo.findOne({
      where: { id: bidId, jobId, authorId },
      relations: { job: true },
    })
    return bid
  }
}

export function findPostedBidWithoutAuthor({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ jobId, bidId }: { jobId: string; bidId: string }) => {
    const BidRepo = entityManager.getRepository(Bid)
    const bid = await BidRepo.findOne({
      where: { id: bidId, jobId },
    })
    return bid
  }
}

export function findUserBid({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ authorId, jobId }: { authorId: number; jobId: string }) => {
    const BidRepo = entityManager.getRepository(Bid)
    const bid = await BidRepo.findOne({
      where: { authorId, jobId },
    })
    return bid
  }
}

export function findAcceptedBidOnJob({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ bidId }: { bidId: string }) => {
    const BidRepo = entityManager.getRepository(Bid)
    const bid = await BidRepo.findOne({
      where: { id: bidId, state: BID_STATE.ACCEPTED },
    })
    return bid
  }
}

export function findAcceptedBidOnJobWithJobId({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ jobId }: { jobId: string }) => {
    const BidRepo = entityManager.getRepository(Bid)
    const bid = await BidRepo.findOne({
      where: { jobId, state: BID_STATE.ACCEPTED },
      relations: { author: true, job: { author: true, contractor: true } },
    })
    return bid
  }
}

export function findJobsBid({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ jobId }: { jobId: string }) => {
    const BidRepo = entityManager.getRepository(Bid)
    const bids = await BidRepo.find({
      where: { jobId },
    })
    return bids
  }
}

export function findOneOrFailBid({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ bidId }: { bidId: string }) => {
    const Bidrepo = entityManager.getRepository(Bid)
    const bid = await Bidrepo.findOneOrFail({
      where: { id: bidId },
      relations: { author: true },
    })
    return bid
  }
}

export function selectMyBids({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({
    page,
    pageSize,
    authorId,
  }: {
    page: number
    pageSize: number
    authorId: number
  }) => {
    return entityManager
      .createQueryBuilder(Bid, 'bid')
      .leftJoinAndSelect('bid.author', 'author')
      .leftJoinAndSelect('bid.job', 'job')
      .leftJoinAndSelect('job.author', 'jobAuthor')
      .where('bid.authorId = :authorId', {
        authorId,
      })
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .orderBy({ 'bid.createdAt': 'DESC' })
  }
}
export function selectBid({ entityManager }: { entityManager: EntityManager }) {
  return ({ userId, bidId }: { userId: number; bidId: string }) => {
    return entityManager
      .createQueryBuilder(Bid, 'bid')
      .leftJoinAndSelect('bid.author', 'author')
      .leftJoinAndSelect('bid.job', 'job')
      .leftJoinAndSelect('job.author', 'jobAuthor')
      .where(
        'bid.id = :bidId AND (bid.authorId = :userId OR job.authorId = :userId)',
        {
          bidId,
          userId,
        }
      )
  }
}
