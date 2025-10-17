import { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { checkPhoneNumberAvailbility } from '../../../domain/user/checkAvailbility'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

export { registerPhoneNumberAvailabilityController }

function registerPhoneNumberAvailabilityController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/phone-number/:phoneNumber/check-availability',
      schema: getCheckPhoneNumberAvailabilitySchema(),
      handler: async (req, reply) => {
        const { phoneNumber } = req.params

        const isPhoneNumberTaken = await checkPhoneNumberAvailbility({
          entityManager,
        })(phoneNumber)

        if (!isPhoneNumberTaken) {
          return reply
            .status(400)
            .send(phoneNumberTakenResponse(phoneNumber, 'phoneNumber'))
        }

        return reply.status(200).send({
          data: phoneNumber,
        })
      },
    })
  }
}

function phoneNumberTakenResponse(phoneNumber: string, pointer: string) {
  return {
    errors: [
      {
        title: 'PhoneNumber taken',
        detail: `PhoneNumber ${JSON.stringify(phoneNumber)} is already taken`,
        source: { pointer },
      },
    ],
  }
}

function getCheckPhoneNumberAvailabilitySchema() {
  return {
    description: 'Check phone number availability',
    summary: 'Check phone number availability',
    tags: ['users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        phoneNumber: {
          type: 'string',
          pattern: '^\\+[1-9]\\d{1,14}$',
        },
      },
      required: ['phoneNumber'],
    } as const),

    response: {
      200: jsonApi.object({
        description: 'Phone number is available to use',
        properties: {
          data: {
            type: 'string',
          },
        },
        required: ['data'],
      } as const),
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}
