import { EntityManager } from 'typeorm'
import { UserVeriffSessions } from '../../database/entity/UserVeriffSessions'

export {
  updateVeriffSessionByFullAutoHook,
  updateVeriffSessionByDescionHook,
  updateVeriffSessionByEventHook,
}
function updateVeriffSessionByFullAutoHook(entityManager: EntityManager) {
  return async ({
    userId,
    data,
  }: {
    userId: number
    data: {
      id: number
      sessionId: string
      status: string
      descision: string
    }
  }) => {
    const { id, sessionId, descision } = data
    const veriffSession = await entityManager.update(
      UserVeriffSessions,
      { id, sessionId, userId },
      {
        status: descision,
      }
    )
    return veriffSession
  }
}

function updateVeriffSessionByDescionHook(entityManager: EntityManager) {
  return async ({
    userId,
    data,
  }: {
    userId: number
    data: {
      id: number
      sessionId: string
      status: string
      reason: string
      reasonCode: string
    }
  }) => {
    const { id, sessionId, status, reason, reasonCode } = data
    const veriffSession = await entityManager.update(
      UserVeriffSessions,
      { id, sessionId, userId },
      {
        status,
        reason,
        reasonCode,
      }
    )
    return veriffSession
  }
}

function updateVeriffSessionByEventHook(entityManager: EntityManager) {
  return async ({
    userId,
    data,
  }: {
    userId: number
    data: {
      id: number
      sessionId: string
      status: string
      responseCode: string
    }
  }) => {
    const { id, sessionId, status, responseCode } = data
    const veriffSession = await entityManager.update(
      UserVeriffSessions,
      { id, sessionId, userId },
      {
        status,
        responseCode,
      }
    )
    return veriffSession
  }
}
