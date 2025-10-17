import { OAuth2Client } from 'google-auth-library'
import { config } from '../domain/token/key'

export { getGoogleUser }

const clientId = config.googleClientId
const clientSecret = config.googleClientSecret
const redirectUri = config.googleRedirectUrl

async function getGoogleUser(code) {
  try {
    const client = new OAuth2Client(clientId, clientSecret, redirectUri)

    const { tokens } = await client.getToken({
      code,
      redirect_uri: redirectUri,
    })
    const data = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: clientId,
    })

    const payload = data.getPayload()
    return {
      providerId: payload.sub,
      email: payload.email,
      name: payload.name,
      firstName: payload.given_name,
      lastName: payload.family_name,
      picture: payload.picture,
    }
  } catch (error) {
    console.log('🚀 ~ getTokens ~ error:', error)
  }
}
