import { EntityManager } from 'typeorm'
import { PushDevice } from '../../database/entity/PushDevice'
export { registerPushDevice, getRegisterPushDevice }

function registerPushDevice({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  const PushDeviceRepo = entityManager.getRepository(PushDevice)

  return async ({
    ownerId,
    registrationToken,
  }: {
    ownerId: number
    registrationToken: string
  }) =>
    PushDeviceRepo.save(PushDeviceRepo.create({ registrationToken, ownerId }))
}

function getRegisterPushDevice({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    ownerId,
    registrationToken,
  }: {
    ownerId: number
    registrationToken: string
  }) =>
    await entityManager.findOne(PushDevice, {
      where: { ownerId, registrationToken },
    })
}
