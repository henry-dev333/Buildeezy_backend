import { AppFastifyInstance } from "../../../openapi";
import { sendMailToMultipleUsers, SUBJECTS, TEMPLATES } from "../../../services/mail";
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export { registerSendLeadsEmailController };

function registerSendLeadsEmailController(app: AppFastifyInstance) {
  return () => {
    app.typedRoute({
      method: 'POST',
      url: '/leads/send-email',
      schema: sendLeadsEmailSchema(),
      handler: async (req, reply) => {
        try {
          const { users, message } = req.body as { users: { receiverName: string, email: string }[], message?: string };
          
          const results = await sendMailToMultipleUsers(
            users.map((user) => ({
              to: user.email,
              subject: SUBJECTS.REGISTER_INVITATION,
              data: {
                receiverName: `${user.receiverName}`.trim(),
                message,
                appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/register`,
              },
            })),
            TEMPLATES.REGISTER_INVITATION
          )

          return reply.status(200).send({
            success: true,
            message: 'Leads email sent successfully',
            results,
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
        }
      }
    })
  }
}

function sendLeadsEmailSchema() {
  return {
    summary: 'send leads whatsapp message',
    description: 'send leads whatsapp message',
    tags: ['leads'],
    consumes: ['application/json'],
    produces: ['application/json'],
    // body
    body: {
      type: 'object',
      properties: {
        users: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              receiverName: { type: 'string' },
              email: { type: 'string' },
            },
            required: ['receiverName', 'email'],
          }
        },
        message: { type: 'string' },
      },
      required: ['users'],
    },
    // response
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          results: { type: 'object' },
        },
        required: ['success', 'message', 'results'],
      } as const),
      400: jsonApi.validationErrorResponse(),
      422: jsonApi.validationErrorResponse(),
    },
  }
}