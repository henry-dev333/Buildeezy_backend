import { EntityManager, In } from 'typeorm'
import { UserCategory } from '../../database/entity/UserCategory'

export { listUserCategories }

function listUserCategories({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (types: string[]) => {
    const updated = ['common', ...types]
    return await entityManager.find(UserCategory, {
      where: { type: In(updated), status: 1 },
    })
  }
}
