import { EntityManager } from 'typeorm'
import { VeriffResponse } from './createSession'
import { UserVeriffSessions } from '../../database/entity/UserVeriffSessions'
import { updateVeriffSessionByDescionHook } from './updateSession'
export { changeSessionStatusViaDecisionHook }
type VeriffDescisonHookResponse = {
  status: string
  verification: {
    id: string
    vendorData: string
    status: string
    code: string
    reason: string
    reasonCode: string
  }
}

function changeSessionStatusViaDecisionHook({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (veriffResponse: VeriffDescisonHookResponse) => {
    const { verification } = veriffResponse
    const decisionHookResponseCodes = ['9001', '9102', '9103', '9104', '9121']
    if (decisionHookResponseCodes.includes(veriffResponse.verification.code)) {
      const veriffSession = await entityManager.findOne(UserVeriffSessions, {
        where: {
          sessionId: veriffResponse.verification.id,
        },
        relations: {
          user: true,
        },
      })
      if (!veriffSession) {
        return null
      }

      await updateVeriffSessionByDescionHook(entityManager)({
        userId: veriffSession.user.id,
        data: {
          id: veriffSession.id,
          sessionId: verification.id,
          reason: verification.reason,
          reasonCode: verification.reasonCode,
          status: verification.status,
        },
      })
      return veriffSession
    }
  }
}
