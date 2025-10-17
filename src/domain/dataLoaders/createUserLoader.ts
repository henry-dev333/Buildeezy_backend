// import DataLoader from 'dataloader'
// import { EntityManager, In } from 'typeorm'
// import { User } from '../../database/entity/User'
// export { createUserLoader }

// function createUserLoader({ entityManager }: { entityManager: EntityManager }) {
//   return new DataLoader(
//     async (userIds: readonly number[]) => {
//       const users = await entityManager.find(User, {
//         where: { id: In(userIds as number[]) },
//       })
//       const usersById = new Map(users.map((user) => [user.id, user]))

//       return userIds.map((userId) => {
//         const user = usersById.get(userId)

//         if (!user) {
//           throw new Error(`Failed to load user with id ${userId}`)
//         }

//         return user
//       })
//     },
//     { maxBatchSize: 100 }
//   )
// }

import DataLoader from 'dataloader'
import { EntityManager, In } from 'typeorm'
import { User } from '../../database/entity/User'

export { createUserLoader }

function createUserLoader({ entityManager }: { entityManager: EntityManager }) {
  return new DataLoader(
    async (userIds: readonly number[]) => {
      const users = await entityManager.find(User, {
        where: { id: In(userIds as number[]) },
      })

      const usersById = new Map(users.map((user) => [user.id, user]))

      return userIds.map((userId) => {
        const user = usersById.get(userId)

        if (!user) {
          console.warn(
            `⚠️ Warning: Missing user with id ${userId}. Returning null instead of throwing.`
          )
          return null // ✅ return null instead of throwing
        }

        return user
      })
    },
    { maxBatchSize: 100 }
  )
}
