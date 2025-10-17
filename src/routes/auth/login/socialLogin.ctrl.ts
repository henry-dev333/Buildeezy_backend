import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { decryption } from '../../../utility/decryption/decryption'
import { findUserByDetails } from '../../../domain/user/findUser'
import { buildUserResource } from '../../resources/UserResource'
import { getGoogleUser } from '../../../services/google'
import { generateAccessToken } from '../../../domain/token/accessToken'
import { STATUS } from '../../../database/entity/User'

export { registerSocialLoginController }

type GoogleUser = {
  providerId: string
  email: string
  name: string
  firstName: string
  lastName: string
  picture: string
}

function registerSocialLoginController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/social-login',
      schema: googleLoginSchema(),
      handler: async (req, reply) => {
        const { type: _type, credentials } = req.body.data
        try {
          const decryptedData = decryption(credentials)
          const {
            code,
            provider,
          }: {
            code: string
            provider: string
          } = JSON.parse(decryptedData)

          let googleUser: GoogleUser | null = null

          if (provider === 'google') {
            googleUser = await getGoogleUser(code)
            const user = await findUserByDetails({ entityManager })({
              email: googleUser.email,
            })
            if (!user) {
              return reply.status(425).send({
                errors: [
                  {
                    title:
                      'User does not exist. Please register to create an account.',
                    detail:
                      'User does not exist. Please register to create an account.',
                    meta: {
                      user: googleUser,
                      providerType: provider,
                    },
                  },
                ],
              })
            }
            if (user.status === STATUS.DEACTIVETED) {
              return reply.status(200).send({
                data: {
                  status: user.status,
                  email: user.email,
                },
              })
            }
            const { accessToken } = await generateAccessToken({
              entityManager,
            })({
              userId: user.id,
              userType: user.userType,
              rememberMe: false,
            })
            return reply.status(200).send({
              data: {
                ...buildUserResource(user),
                session: { accessToken },
              },
            })
          } else {
            const user = await findUserByDetails({ entityManager })({
              email: code,
            })
            if (!user) {
              return reply.status(425).send({
                errors: [
                  {
                    title:
                      'User does not exist. Please register to create an account.',
                    detail:
                      'User does not exist. Please register to create an account.',
                    meta: { user: null, providerType: provider },
                  },
                ],
              })
            }
            const { accessToken } = await generateAccessToken({
              entityManager,
            })({
              userId: user.id,
              userType: user.userType,
              rememberMe: false,
            })
            return reply.status(200).send({
              data: {
                ...buildUserResource(user),
                session: { accessToken },
              },
            })
          }
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
          return reply.status(503).send({
            errors: [
              {
                title: 'Something went wrong',
                detail: error?.message || 'Something went wrong',
              },
            ],
          })
        }
      },
    })
  }
}

const description = `google login is used to sign in using  google.
`

function googleLoginSchema() {
  return {
    summary: 'Sign in using facebook, google',
    description,
    tags: ['authentication'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: jsonApi.object({
      properties: {
        data: {
          type: 'object',
          properties: {
            type: jsonApi.type('credentials'),
            credentials: { type: 'string' },
          },
          required: ['type', 'credentials'],
        } as const,
      },
      required: ['data'],
    } as const),

    response: {
      200: {
        description: 'User logged in successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref('AuthenticatedUser')],
            },
          },
          required: ['data'],
        } as const),
      },
      425: jsonApi.errorResponse(
        'User does not exist. Please register to create an account.'
      ),
      503: jsonApi.errorResponse('Something went wrong'),
    } as const,
  }
}
