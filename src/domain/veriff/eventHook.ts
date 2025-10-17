import { EntityManager } from 'typeorm'
import { VeriffResponse } from './createSession'
import { UserVeriffSessions } from '../../database/entity/UserVeriffSessions'
import { updateVeriffSessionByEventHook } from './updateSession'
export { changeSessionStatusViaEventHook }

type VeriffEventHookResponse = {
  id: string
  code: string
  action: string
  vendorData: string
}

function changeSessionStatusViaEventHook({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (veriffResponse: VeriffEventHookResponse) => {
    const eventHookResponseCodes = ['7001', '7002']
    if (eventHookResponseCodes.includes(veriffResponse.code)) {
      const veriffSession = await entityManager.findOne(UserVeriffSessions, {
        where: {
          sessionId: veriffResponse.id,
        },
        relations: {
          user: true,
        },
      })
      if (!veriffSession) {
        return null
      }

      await updateVeriffSessionByEventHook(entityManager)({
        userId: veriffSession.user.id,
        data: {
          id: veriffSession.id,
          sessionId: veriffResponse.id,
          status: veriffResponse.action,
          responseCode: veriffResponse.code,
        },
      })
      return veriffSession
    }
  }
}
