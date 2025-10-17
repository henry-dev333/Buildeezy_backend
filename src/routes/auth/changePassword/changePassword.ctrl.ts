import type { EntityManager } from 'typeorm'
import {
  decryptText,
  hashPassword
} from '../../../domain/auth/password'
import { findUserByDetails } from '../../../domain/user/findUser'
import { updateUserByEmail } from '../../../domain/user/updateUser'
import { AppFastifyInstance } from '../../../openapi'
import { sendMail, SUBJECTS, TEMPLATES } from '../../../services/mail'
import { sendWhatsAppAlert } from '../../../services/messageBird'
import { decryption } from '../../../utility/decryption/decryption'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

export { registerChangePasswordController }

function registerChangePasswordController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/change-password',
      schema: changePasswordSchema(),
      handler: async (req, reply) => {
        const { type: _type, credentials } = req.body.data
        const decryptedData = decryption(credentials)
        const {
          email,
          status: verified,
          password,
        }: {
          email: string
          status: string
          password: string
        } = JSON.parse(decryptedData)

        const status = decryptText(verified)

        if (status !== 'verified') {
          return reply.status(503).send({
            errors: [
              {
                title: 'Invalid data',
                detail: 'Invalid data',
              },
            ],
          })
        }

        const user = await findUserByDetails({ entityManager })({ email })
        if (!user) {
          return reply
            .status(400)
            .send(invalidError('Invalid data', '/data/email'))
        }

        await updateUserByEmail({ entityManager })({
          email: user.email,
          payload: {
            password: await hashPassword(password),
            isPasswordChanged: true,
          },
        })

        // Notify user via email
        await sendMail({
          identifier: TEMPLATES.PASSWORD_CHANGE,
          data: {
            userName: `${user.firstName} ${user.lastName || ""}`.trim()
          },
          subject: SUBJECTS.PASSWORD_CHANGE,
          to: user.email
        })

        // notify user via whatsapp
        await sendWhatsAppAlert(
          {
            phoneNumber: user.phoneNumber,
            template: "PWD_CHANGE",
            receiverName: `${user.firstName} ${user.lastName || ""}`.trim(), // receiver_name
            appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/`
          }
        )

        return reply.status(200).send()
      },
    })
  }
}

function changePasswordSchema() {
  return {
    summary: 'change password',
    description: 'change password',
    tags: ['authentication'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: jsonApi.object({
      properties: {
        data: {
          type: 'object',
          properties: {
            type: jsonApi.type('change_password'),
            credentials: { type: 'string' },
          },
          required: ['type', 'credentials'],
        } as const,
      },
      required: ['data'],
    } as const),

    response: {
      200: jsonApi.emptyResponse('Password reset successfully'),
      400: jsonApi.validationErrorResponse(),
      503: jsonApi.errorResponse('Invalid data'),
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
