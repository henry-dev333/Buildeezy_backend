import type { EntityManager } from 'typeorm'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { sendWhatsappMessage } from '../../../services/twilio'
import { sendMail, SUBJECTS, TEMPLATES } from '../../../services/mail'
import { generateOTP } from '../../../domain/auth/otp'
import { decryption, encryption } from '../../../utility/decryption/decryption'
import { createOtpToken } from '../../../domain/token/otpTokens'

export { registerSendOtpController }

function registerSendOtpController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/send-otp',
      schema: sendOtpSchema(),
      handler: async (req, reply) => {
        const decryptedData = decryption(req.body.data.otpData)
        const {
          email,
          phoneNumber,
        }: {
          email: string
          phoneNumber: string
        } = JSON.parse(decryptedData)
        const otp = generateOTP()
        const family = encryption(JSON.stringify({ email, otp }))
        const token = await createOtpToken({ entityManager })({ family })

        await sendWhatsappMessage({
          message: `${otp}`,
          recipients: phoneNumber,
        })

        await sendMail({
          identifier: TEMPLATES.ONETIMEPASSWORD,
          data: { otp, fullName: `User` },
          subject: SUBJECTS.ONETIMEPASSWORD,
          to: email,
        })

        return reply.status(201).send({ token: token.id })
      },
    })
  }
}

function sendOtpSchema() {
  return {
    summary: 'send OTP',
    description: 'send OTP',
    tags: ['authentication'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: jsonApi.object({
      properties: {
        data: {
          type: 'object',
          properties: {
            type: jsonApi.type('otp_request'),
            otpData: { type: 'string' },
          },
          required: ['type', 'otpData'],
        } as const,
      },
      required: ['data'],
    } as const),

    response: {
      204: jsonApi.emptyResponse('OTP sent successfully'),
      201: {
        description: 'Otp sent successfully',
        ...jsonApi.object({
          properties: {
            token: { type: 'string' },
          },
          required: ['token'],
        } as const),
      },
      400: jsonApi.errorResponse(
        'Email not registered. Please check or sign up.'
      ),
    } as const,
  }
}
