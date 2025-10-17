import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import {
  EmailTakenError,
  PhoneNumberTakenError,
} from '../../../domain/auth/register/socialRegister'
import { buildUserResource } from '../../resources/UserResource'
import { createUser } from '../../../domain/auth/register/register'
import { generateAccessToken } from '../../../domain/token/accessToken'
import { decryptText } from '../../../domain/auth/password'

export { registerRegisterController }

function registerRegisterController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/register',
      schema: registerSchema(),
      handler: async (req, reply) => {
        const { type: _type, token, ...payload } = req.body.data
        try {
          const status = decryptText(token)
          if (status !== 'verified') {
            return reply
              .status(400)
              .send(
                phoneNumberTakenResponse('Invalid token details', '/data/token')
              )
          }
          const user = await createUser({ entityManager })({ ...payload })
          const { accessToken }: { accessToken: string } =
            await generateAccessToken({ entityManager })({
              userId: user.id,
              userType: user.userType,
            })

          return reply.status(201).send({
            data: {
              ...buildUserResource(user),
              session: { accessToken },
            },
          })
        } catch (error) {
          if (error instanceof EmailTakenError) {
            return reply
              .status(400)
              .send(emailTakenResponse(error.email, '/data/email'))
          }
          if (error instanceof PhoneNumberTakenError) {
            req.log.warn(
              `account with phone number "${error.phoneNumber}" already exists`
            )
            return reply
              .status(400)
              .send(
                phoneNumberTakenResponse(error.phoneNumber, '/data/phoneNumber')
              )
          }
          return reply.status(400).send({
            errors: [
              {
                title: 'Something went wrong',
                detail: `Something went wrong`,
                source: { pointer: '/register' },
              },
            ],
          })
        }
      },
    })
  }
}

const description = `register is used to register via email.
`

function registerSchema() {
  return {
    summary: 'social register using email',
    description,
    tags: ['authentication'],
    consumes: ['application/json'],
    produces: ['application/json'],

    querystring: jsonApi.object({
      properties: {
        include: jsonApi.includeQuery(['user', 'session']),
      },
    } as const),

    body: jsonApi.object({
      properties: {
        data: {
          type: 'object',
          properties: {
            type: jsonApi.type('user_request'),
            firstName: { type: 'string' },
            token: { type: 'string' },
            lastName: { type: 'string' },
            password: { type: 'string' },
            email: { type: 'string', format: 'email' },
            userType: { type: 'string' },
            phoneNumber: { type: 'string', pattern: '^\\+[1-9]\\d{1,14}$' },
            country: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                isoCode: { type: 'string' },
                flag: { type: 'string' },
                phoneCode: { type: 'string' },
                currency: { type: 'string' },
                latitude: { type: 'string' },
                longitude: { type: 'string' },
                timezones: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      zoneName: { type: 'string' },
                      gmtOffset: { type: 'integer' },
                      gmtOffsetName: { type: 'string' },
                      abbreviation: { type: 'string' },
                      tzName: { type: 'string' },
                    },
                  },
                },
              },
            },
            city: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                countryCode: { type: 'string' },
                stateCode: { type: 'string' },
                latitude: { type: 'string' },
                longitude: { type: 'string' },
              },
            },
          },
          required: [
            'type',
            'firstName',
            'lastName',
            'email',
            'userType',
            'phoneNumber',
            'country',
            'city',
            'password',
            'token',
          ],
        } as const,
      },
      required: ['data'],
    } as const),

    response: {
      201: {
        description: 'User created successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref('AuthenticatedUser')],
            },
          },
          required: ['data'],
        } as const),
      },
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}

function phoneNumberTakenResponse(phoneNumber: string, pointer: string) {
  return {
    errors: [
      {
        title: 'Phone number taken',
        detail: `${phoneNumber}`,
        source: { pointer },
      },
    ],
  }
}

function emailTakenResponse(email: string, pointer: string) {
  return {
    errors: [
      {
        title: 'Email taken',
        detail: `${email}`,
        source: { pointer },
      },
    ],
  }
}
