import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import {
  createSocialUser,
  EmailTakenError,
  PhoneNumberTakenError,
} from '../../../domain/auth/register/socialRegister'
import { buildUserResource } from '../../resources/UserResource'
import { generateAccessToken } from '../../../domain/token/accessToken'

export { registerSocialRegisterController }

function registerSocialRegisterController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/social-register',
      schema: socialRegisterSchema(),
      handler: async (req, reply) => {
        const { type: _type, ...payload } = req.body.data
        try {
          const user = await createSocialUser({ entityManager })({ ...payload })
          const { accessToken } = req.query.include?.includes('session')
            ? await generateAccessToken({ entityManager })({
                userId: user.id,
                userType: user.userType,
              })
            : null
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
        }
      },
    })
  }
}

const description = `social register is used to register via facebook, google.
`

function socialRegisterSchema() {
  return {
    summary: 'social register using facebook, google',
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
            type: jsonApi.type('social_user_request'),
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string', format: 'email' },
            userType: { type: 'string' },
            phoneNumber: { type: 'string', pattern: '^\\+[1-9]\\d{1,14}$' },
            providerId: { type: 'string' },
            providerType: { type: 'string' },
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
            'providerId',
            'providerType',
            'country',
            'city',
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
        detail: `The phone number ${phoneNumber} is already taken`,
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
        detail: `The email ${email} is already taken`,
        source: { pointer },
      },
    ],
  }
}
