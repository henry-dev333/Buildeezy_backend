import jsonwebtoken, { JwtPayload } from 'jsonwebtoken'
import { EntityManager } from 'typeorm'
import { createHash, randomBytes } from 'crypto'
import { RefreshToken } from '../../database/entity/RefreshToken'
import { config } from './key'

export {
  extractBearerToken,
  verifyAccessToken,
  generateAccessToken,
  generateSessionId,
  verifyRefreshToken,
  deleteSession,
  generateSecureToken,
}
const privateKeyID = config.tokenPrivateKey

function extractBearerToken(token: string) {
  if (!token.startsWith('Bearer ')) {
    return null
  }
  return token.slice(7).trim()
}

function generateAccessToken({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    userId,
    userType,
    rememberMe = false,
  }: {
    userId: number
    userType: string
    rememberMe?: boolean
  }) => {
    const nowEpoch = Math.floor(Date.now() / 1000)

    const session = await createSession({ entityManager })(userId)

    const accessToken: string = await jsonwebtoken.sign(
      {
        userId,
        userType,
        sessionId: session.id,
      },
      privateKeyID,
      {
        algorithm: 'RS256',
        expiresIn: nowEpoch + 30 * 60,
      }
    )

    const refreshToken: string | null = rememberMe
      ? await jsonwebtoken.sign(
          {
            userId,
            userType,
          },
          privateKeyID,
          {
            algorithm: 'RS256',
            expiresIn: nowEpoch + 30 * 24 * 60 * 60,
          }
        )
      : null

    return { accessToken, refreshToken }
  }
}

const verifyAccessToken =
  () =>
  async ({ accessToken }: { accessToken: string }) => {
    const payload = (await jsonwebtoken.verify(
      accessToken,
      privateKeyID
    )) as JwtPayload

    if (!payload) {
      throw new Error('Invalid  header in JWT token')
    }

    return {
      userId: payload.userId,
      userType: payload.userType,
      sessionId: payload.sessionId,
    }
  }

const verifyRefreshToken =
  () =>
  async ({ refreshToken }: { refreshToken: string }) => {
    const payload = (await jsonwebtoken.verify(
      refreshToken,
      privateKeyID
    )) as JwtPayload

    if (!payload) {
      throw new Error('Invalid  header in JWT token')
    }

    return {
      userId: payload.userId,
      userType: payload.userType,
    }
  }

function generateSessionId({
  accessToken,
  refreshToken,
}: {
  accessToken: string
  refreshToken: string
}): string {
  if (!accessToken.length || !refreshToken.length) {
    throw new Error('AccessToken and refreshToken cannot be empty')
  }

  return createHash('sha1')
    .update(`${accessToken} ${refreshToken}`)
    .digest('base64')
}

function createSession({ entityManager }: { entityManager: EntityManager }) {
  return async (userId: number) => {
    return await entityManager.save(RefreshToken, { userId })
  }
}

function deleteSession({ entityManager }: { entityManager: EntityManager }) {
  return async (sessionId: string) => {
    await entityManager.delete(RefreshToken, { id: sessionId })
  }
}

function generateSecureToken(length = 32, encoding: BufferEncoding = 'hex'): string {
  // Validate parameters
  if (length < 16) {
    throw new Error('Token length must be at least 16 characters');
  }

  // Generate cryptographically strong random bytes
  const buffer = randomBytes(length);

  // Convert to the specified encoding
  let token = buffer.toString(encoding);

  // If we need more length than the encoding provides, hash it
  if (token.length < length) {
    const hash = createHash('sha256');
    hash.update(token);
    token = hash.digest('hex').substring(0, length);
  }

  return token;
}