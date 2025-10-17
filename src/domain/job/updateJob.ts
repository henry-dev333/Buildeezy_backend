import { EntityManager } from 'typeorm'
import { Job } from '../../database/entity/Job'
import { CreateJobArgs } from './createJob'
import { findOneOrFailCreatedJob } from './getJob'

export function updateJob({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    jobId,
    payload,
  }: {
    userId: number
    jobId: string
    payload: CreateJobArgs
  }) => {
    const { pinned, ...otherFields } = payload
    const updatedData: any = {
      ...otherFields,
    }
    if (typeof pinned === 'boolean') {
      updatedData.pinnedAt = pinned ? new Date() : null
    }
    await entityManager.update(
      Job,
      { authorId: userId, id: jobId },
      {
        ...updatedData,
      }
    )
    const updatedJob = await findOneOrFailCreatedJob({ entityManager })({
      userId,
      jobId,
    })
    return updatedJob
  }
}
