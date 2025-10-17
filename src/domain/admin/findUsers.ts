import { EntityManager } from 'typeorm'
import { selectUser } from '../user/findUser'
import { USER_TYPE } from '../../database/entity/User'

export function findUserById({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (userId: number) => {
    const user = selectUser({ entityManager }).where('user.id = :userId', {
      userId,
    })

    return await user.getOneOrFail()
  }
}

export function findAdminUsers({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({
    page,
    pageSize,
    userType,
  }: {
    page: number
    pageSize: number
    userType: USER_TYPE
  }) => {
    const userQuery = selectUser({ entityManager }).where(
      'user.userType NOT IN (:...userTypes)',
      { userTypes: [USER_TYPE.ADMIN] }
    )

    if (userType) {
      userQuery.andWhere('user.userType = :userType', { userType })
    }

    return userQuery.orderBy({ 'user.createdAt': 'DESC' })
  }
}
