import { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { checkEmailAvailbility } from '../../../domain/user/checkAvailbility'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

export { registerEmailAvailabilityController }

function registerEmailAvailabilityController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/email/:email/check-availability',
      schema: getCheckEmailAvailabilitySchema(),
      handler: async (req, reply) => {
        const { email } = req.params

        const isEmailAvailable = await checkEmailAvailbility({
          entityManager,
        })(email)

        if (!isEmailAvailable) {
          return reply.status(400).send(emailTakenResponse(email, 'email'))
        }

        return reply.status(200).send({
          data: email,
        })
      },
    })
  }
}

function emailTakenResponse(email: string, pointer: string) {
  return {
    errors: [
      {
        title: 'Email taken',
        detail: `Email ${JSON.stringify(email)} is already taken`,
        source: { pointer },
      },
    ],
  }
}

function getCheckEmailAvailabilitySchema() {
  return {
    description: 'Check email availability',
    summary: 'Check email availability',
    tags: ['users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        email: {
          type: 'string',
          format: 'email',
        },
      },
      required: ['email'],
    } as const),

    response: {
      200: jsonApi.object({
        description: 'Email is available to use',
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
