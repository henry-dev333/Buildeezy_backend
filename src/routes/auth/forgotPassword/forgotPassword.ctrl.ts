import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUserByDetails } from '../../../domain/user/findUser'
import { sendWhatsappMessage } from '../../../services/twilio'
import { sendMail, SUBJECTS, TEMPLATES } from '../../../services/mail'
import { generateOTP } from '../../../domain/auth/otp'
import { updateUserByEmail } from '../../../domain/user/updateUser'
import { encryption } from '../../../utility/decryption/decryption'
import { createOtpToken } from '../../../domain/token/otpTokens'

export { registerForgotPasswordController }

function registerForgotPasswordController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/forgot-password',
      schema: forgotPasswordSchema(),
      handler: async (req, reply) => {
        const { type: _type, email } = req.body.data

        const user = await findUserByDetails({ entityManager })({ email })
        if (!user) {
          return reply.status(400).send({
            errors: [
              {
                title: 'Email not registered. Please check or sign up.',
                detail: 'Email not registered. Please check or sign up.',
              },
            ],
          })
        }
        const otp = generateOTP()
        const family = encryption(JSON.stringify({ email, otp }))
        const token = await createOtpToken({ entityManager })({ family })

        await sendWhatsappMessage({
          message: `${otp}`,
          recipients: user.phoneNumber,
        })

        await sendMail({
          identifier: TEMPLATES.ONETIMEPASSWORD,
          data: { otp, fullName: `${user?.firstName} ${user?.lastName}` },
          subject: SUBJECTS.ONETIMEPASSWORD,
          to: user.email,
        })

        return reply.status(201).send({ token: token.id })
      },
    })
  }
}

function forgotPasswordSchema() {
  return {
    summary: 'forgot password',
    description: 'forgot password',
    tags: ['authentication'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: jsonApi.object({
      properties: {
        data: {
          type: 'object',
          properties: {
            type: jsonApi.type('forgot_password_request'),
            email: { type: 'string', format: 'email' },
          },
          required: ['type', 'email'],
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
