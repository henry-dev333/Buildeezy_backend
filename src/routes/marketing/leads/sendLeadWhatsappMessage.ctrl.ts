import { AppFastifyInstance } from "../../../openapi";
import { sendWhatsAppAlertToMultipleUsers } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export { registerSendLeadsWhatsappMessageController };

function registerSendLeadsWhatsappMessageController(app: AppFastifyInstance) {
  return () => {
    app.typedRoute({
      method: 'POST',
      url: '/leads/send-whatsapp-message',
      schema: sendLeadsWhatsappMessageSchema(),
      handler: async (req, reply) => {
        try {
          const { users, message } = req.body as { users: { receiverName: string, phoneNumber: string }[], message?: string };
          
          const results = await sendWhatsAppAlertToMultipleUsers(
            message ? "LEADS_INVITATION_CUSTOM_MESSAGE" : "LEADS_INVITATION", 
            users.map((user) => ({
              phoneNumber: user.phoneNumber,
              receiverName: `${user.receiverName}`.trim(), // receiver_name
              appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/register`, // app_link
              contentArgs: message ? [message] : undefined,
            })))

          return reply.status(200).send({
            success: true,
            message: 'Leads uploaded successfully',
            results,
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
        }
      }
    })
  }
}

function sendLeadsWhatsappMessageSchema() {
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
              phoneNumber: { type: 'string' },
            },
            required: ['receiverName', 'phoneNumber'],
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