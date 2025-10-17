import { EntityManager } from 'typeorm'
import { User } from '../../database/entity/User'

export { checkEmailAvailbility, checkPhoneNumberAvailbility }

function checkEmailAvailbility({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (email: string) => {
    const user = await entityManager.findOne(User, { where: { email } })
    return !user
  }
}

function checkPhoneNumberAvailbility({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (phoneNumber: string) => {
    const user = await entityManager.findOne(User, { where: { phoneNumber } })
    return !user
  }
}
