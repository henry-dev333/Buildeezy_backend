import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { decryption } from '../../../utility/decryption/decryption'
import { findUserByDetails } from '../../../domain/user/findUser'
import { encryptText, isPasswordValid } from '../../../domain/auth/password'
import { deleteOtpToken, findOtpToken } from '../../../domain/token/otpTokens'

export { registerVerifyOtpController }

function registerVerifyOtpController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/verify-otp',
      schema: verifyOtpSchema(),
      handler: async (req, reply) => {
        const { type: _type, resetData } = req.body.data
        const decryptedData = decryption(resetData)
        const {
          token,
          otp,
        }: {
          token: string
          otp: string
        } = JSON.parse(decryptedData)

        const otpToken = await findOtpToken({ entityManager })({ id: token })

        if (!otpToken) {
          return reply
            .status(400)
            .send(invalidError('Incorrect otp', '/data/otp'))
        }

        const decryptedOtpToken = decryption(otpToken.family)
        const {
          otp: decryptedTokenOtp,
        }: {
          otp: string
        } = JSON.parse(decryptedOtpToken)

        if (otp !== decryptedTokenOtp) {
          return reply
            .status(400)
            .send(invalidError('Incorrect otp', '/data/otp'))
        }

        await deleteOtpToken({ entityManager })({ id: otpToken.id })

        return reply.status(200).send({
          data: { status: encryptText('verified') },
        })
      },
    })
  }
}

function verifyOtpSchema() {
  return {
    summary: 'verify reset otp',
    description: 'verify reset otp',
    tags: ['authentication'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: jsonApi.object({
      properties: {
        data: {
          type: 'object',
          properties: {
            type: jsonApi.type('credentials'),
            resetData: { type: 'string' },
          },
          required: ['type', 'resetData'],
        } as const,
      },
      required: ['data'],
    } as const),

    response: {
      200: {
        description: 'OTP verified successfully',
        ...jsonApi.object({
          properties: {
            data: {
              type: 'object',
              properties: {
                status: { type: 'string' },
              },
            },
          },
          required: ['data'],
        } as const),
      },
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}

function invalidError(message: string, pointer: string) {
  return {
    errors: [
      {
        title: message,
        detail: message,
        source: { pointer },
      },
    ],
  }
}
