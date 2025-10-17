import axios from 'axios'
import { EntityManager } from 'typeorm'
import { UserVeriffSessions } from '../../database/entity/UserVeriffSessions'
import { config } from '../token/key'

const VERIFF_API_URL = config.veriffApiUrl
const API_KEY = config.veriffKey

export { insertVeriffSession, createVeriffSession, VeriffResponse, VeriffArgs }

type VeriffResponse = {
  status: string
  verification: {
    code: string
    id: string
    url: string
    vendorData: string
    host: string
    status: string
    sessionToken: string
    responseCode: string
  }
}

type VeriffArgs = {
  id: string
  url: string
  vendorData: string
  host: string
  status: string
  sessionToken: string
  responseCode: string
  code: string
}

async function createVeriffSession(
  email: string
): Promise<VeriffResponse | Error> {
  try {
    const response = await axios.post(
      `${VERIFF_API_URL}/v1/sessions`,
      {
        verification: {
          callback: 'https://veriff.me',
          vendorData: email,
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-AUTH-CLIENT': API_KEY,
        },
      }
    )

    return response.data as VeriffResponse
  } catch (error) {
    return new Error('Unable to create veriff session')
  }
}

function insertVeriffSession(entityManager: EntityManager) {
  return async ({ userId, data }: { userId: number; data: VeriffArgs }) => {
    const {
      id: sessionId,
      url: sessionUrl,
      vendorData: host,
      status,
      sessionToken,
    } = data
    const veriffSession = await entityManager.save(UserVeriffSessions, {
      userId,
      sessionId,
      sessionUrl,
      status,
      sessionToken,
    })
    return veriffSession
  }
}
