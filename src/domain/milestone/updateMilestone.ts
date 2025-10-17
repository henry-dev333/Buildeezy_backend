import { EntityManager } from 'typeorm'
import { MilestoneArgs } from './postMilestone'
import { Milestone, MILESTONE_STATE } from '../../database/entity/Milestone'
import { findOneOrFailMilestone } from './findMilestone'

export function updateMilestone({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    jobId,
    milestoneId,
    payload,
  }: {
    jobId: string
    milestoneId: string
    payload: MilestoneArgs
  }) => {
    await entityManager.update(Milestone, { id: milestoneId, jobId }, payload)
    return await findOneOrFailMilestone({ entityManager })({
      milestoneId,
    })
  }
}

export function acceptOrRejectMilestone({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    jobId,
    milestoneId,
    state = MILESTONE_STATE.ACCEPTED,
  }: {
    jobId: string
    milestoneId: string
    state?: MILESTONE_STATE.ACCEPTED | MILESTONE_STATE.REJECTED
  }) => {
    await entityManager.update(Milestone, { id: milestoneId, jobId }, { state })
    const updatedMilestone = await findOneOrFailMilestone({ entityManager })({
      milestoneId,
    })
    return updatedMilestone
  }
}
