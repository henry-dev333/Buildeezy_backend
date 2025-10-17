import type { EntityManager } from 'typeorm'
import {
  hashPassword,
  isPasswordValid
} from '../../../domain/auth/password'
import {
  findUserByDetailsOrFail
} from '../../../domain/user/findUser'
import { updateUserByEmail } from '../../../domain/user/updateUser'
import { AppFastifyInstance } from '../../../openapi'
import { sendMail, SUBJECTS, TEMPLATES } from '../../../services/mail'
import { sendWhatsAppAlert } from '../../../services/messageBird'
import { decryption } from '../../../utility/decryption/decryption'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

export { registerChangeUserPasswordController }

function registerChangeUserPasswordController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'POST',
      url: '/user/change-password',
      schema: changePasswordSchema(),
      handler: async (req, reply) => {
        const { type: _type, credentials } = req.body.data
        const decryptedData = decryption(credentials)
        const {
          currentPassword,
          newPassword,
        }: {
          currentPassword: string
          newPassword: string
        } = JSON.parse(decryptedData)

        const user = await findUserByDetailsOrFail({ entityManager })(
          req.authorizedUserId
        )

        const validPassword = await isPasswordValid({
          triedPassword: currentPassword,
          passwordHash: user.password,
        })

        if (!user || !validPassword) {
          return reply.status(400).send({
            errors: [
              {
                title: 'Incorrect password provided',
                detail: 'Incorrect password provided',
              },
            ],
          })
        }
        await updateUserByEmail({ entityManager })({
          email: user.email,
          payload: { password: await hashPassword(newPassword) },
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
      400: jsonApi.errorResponse('Incorrect password provided'),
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
