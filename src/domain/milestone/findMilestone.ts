import { EntityManager, In } from 'typeorm'
import { Milestone, MILESTONE_STATE } from '../../database/entity/Milestone'

export function findOneOrFailMilestone({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ milestoneId }: { milestoneId: string }) => {
    const Bidrepo = entityManager.getRepository(Milestone)
    const bid = await Bidrepo.findOneOrFail({
      where: { id: milestoneId },
      relations: { job: true, paymentAndDispute: true },
    })
    return bid
  }
}

export function findMilestone({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    milestoneId,
    jobId,
  }: {
    milestoneId: string
    jobId: string
  }): Promise<Milestone> => {
    const MilestoneRepo = entityManager.getRepository(Milestone)
    const milestone = await MilestoneRepo.findOne({
      where: { id: milestoneId, jobId },
      relations: { job: {
        author: true,
      },
      contractor: true
    },
    })
    return milestone
  }
}

export function findMilestoneWithState({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    milestoneId,
    state,
  }: {
    milestoneId: string
    state: MILESTONE_STATE[]
  }) => {
    const MilestoneRepo = entityManager.getRepository(Milestone)
    const milestone = await MilestoneRepo.findOne({
      where: { id: milestoneId, state: In(state) },
      relations: { 
        job: {
          author: true
        },
        paymentAndDispute: true,
        contractor: true
       },
    })
    return milestone
  }
}
