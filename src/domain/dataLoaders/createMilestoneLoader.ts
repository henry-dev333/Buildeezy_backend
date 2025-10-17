// import DataLoader from 'dataloader'
// import { EntityManager, In } from 'typeorm'
// import { Milestone } from '../../database/entity/Milestone'
// export { createMilestoneLoader }

// function createMilestoneLoader({
//   entityManager,
// }: {
//   entityManager: EntityManager
// }) {
//   return new DataLoader(
//     async (milestoneIds: readonly string[]) => {
//       const milestones = await entityManager.find(Milestone, {
//         where: { id: In(milestoneIds as string[]) },
//         relations: { paymentAndDispute: true },
//       })
//       const milestoneById = new Map(
//         milestones.map((milestone) => [milestone.id, milestone])
//       )

//       return milestoneIds.map((milestoneId) => {
//         const milestone = milestoneById.get(milestoneId)

//         if (!milestone) {
//           throw new Error(`Failed to load milestone with id ${milestoneId}`)
//         }

//         return milestone
//       })
//     },
//     { maxBatchSize: 100 }
//   )
// }

import DataLoader from 'dataloader'
import { EntityManager, In } from 'typeorm'
import { Milestone } from '../../database/entity/Milestone'

export { createMilestoneLoader }

function createMilestoneLoader({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return new DataLoader(
    async (milestoneIds: readonly string[]) => {
      const milestones = await entityManager.find(Milestone, {
        where: { id: In(milestoneIds as string[]) },
        relations: { paymentAndDispute: true },
      })

      const milestoneById = new Map(
        milestones.map((milestone) => [milestone.id, milestone])
      )

      return milestoneIds.map((milestoneId) => {
        const milestone = milestoneById.get(milestoneId)

        if (!milestone) {
          console.warn(
            `⚠️ Warning: Missing milestone with id ${milestoneId}. Returning null instead of throwing.`
          )
          return null // ✅ do not throw, just return null
        }

        return milestone
      })
    },
    { maxBatchSize: 100 }
  )
}
