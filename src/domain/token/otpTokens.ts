import { EntityManager } from 'typeorm'
import { OtpTokens } from '../../database/entity/OtpTokens'
export { createOtpToken, findOtpToken, deleteOtpToken }

function createOtpToken({ entityManager }: { entityManager: EntityManager }) {
  return async ({ family }: { family: string }) => {
    return entityManager.save(OtpTokens, { family })
  }
}

function findOtpToken({ entityManager }: { entityManager: EntityManager }) {
  return async ({ id }: { id: string }) => {
    return entityManager.findOne(OtpTokens, { where: { id } })
  }
}

function deleteOtpToken({ entityManager }: { entityManager: EntityManager }) {
  return async ({ id }: { id: string }) => {
    return await entityManager.delete(OtpTokens, { id })
  }
}
