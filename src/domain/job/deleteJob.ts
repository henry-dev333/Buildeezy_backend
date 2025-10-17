import { EntityManager } from 'typeorm'
import { User } from '../../database/entity/User'
import { Job } from '../../database/entity/Job'

export function deleteJob({ entityManager }: { entityManager: EntityManager }) {
  return async ({ authorId, jobId }: { authorId: number; jobId: string }) => {
    await entityManager.delete(Job, { id: jobId, authorId })
  }
}
