import { EntityManager } from 'typeorm'
import { ProductCategory } from '../../database/entity/ProductCategory'

export { listProductCategories }

function listProductCategories({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async () => {
    return await entityManager.find(ProductCategory, {
      where: { status: 1 },
    })
  }
}
