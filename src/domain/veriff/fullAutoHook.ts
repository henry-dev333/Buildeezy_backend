import { EntityManager } from 'typeorm'
import { VeriffResponse } from './createSession'
import { UserVeriffSessions } from '../../database/entity/UserVeriffSessions'
import { updateVeriffSessionByFullAutoHook } from './updateSession'
import { User } from '../../database/entity/User'

export { changeSessionStatusViaFullAutoHook }

type VeriffFullAutoHookResponse = {
  status: string
  sessionId: string
  vendorData: string
  data: { verification: { decision: string } }
}

function changeSessionStatusViaFullAutoHook({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (veriffResponse: VeriffFullAutoHookResponse) => {
    if (veriffResponse.status === 'success') {
      const veriffSession = await entityManager.findOne(UserVeriffSessions, {
        where: {
          sessionId: veriffResponse.sessionId,
        },
        relations: {
          user: true,
        },
      })
      if (!veriffSession) {
        return null
      }

      await updateVeriffSessionByFullAutoHook(entityManager)({
        userId: veriffSession.user.id,
        data: {
          descision: veriffResponse.data.verification.decision,
          id: veriffSession.id,
          sessionId: veriffSession.sessionId,
          status: veriffResponse.status,
        },
      })

      await entityManager.update(
        User,
        {
          id: veriffSession.user.id,
        },
        { isVerified: true }
      )

      return veriffSession
    }
  }
}
