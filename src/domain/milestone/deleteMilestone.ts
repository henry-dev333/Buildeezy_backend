import { EntityManager } from 'typeorm'
import { Milestone } from '../../database/entity/Milestone'

export function deleteMilestone({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    jobId,
    milestoneId,
  }: {
    jobId: string
    milestoneId: string
  }) => {
    await entityManager.delete(Milestone, { id: milestoneId, jobId })
  }
}
