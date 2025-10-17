import DataLoader from 'dataloader'
import { EntityManager, In } from 'typeorm'
import { Job } from '../../database/entity/Job'
export { createJobLoader }

function createJobLoader({ entityManager }: { entityManager: EntityManager }) {
  return new DataLoader(
    async (jobIds: readonly string[]) => {
      const jobs = await entityManager.find(Job, {
        where: { id: In(jobIds as string[]) },
        relations: { author: true },
      })
      const jobById = new Map(jobs.map((job) => [job.id, job]))

      return jobIds.map((jobId) => {
        const job = jobById.get(jobId)

        if (!job) {
          throw new Error(`Failed to load job with id ${jobId}`)
        }

        return job
      })
    },
    { maxBatchSize: 100 }
  )
}
