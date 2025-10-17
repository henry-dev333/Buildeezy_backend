import { AppFastifyInstance } from "../../../openapi";
import { getMessageHistory, TGetWhatsAppMessageHistoryParams } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export { registerMessagesHistoryController };

function registerMessagesHistoryController(app: AppFastifyInstance) {
  return () => {
    app.typedRoute({
      method: 'GET',
      url: '/marketing/messages-history',
      schema: messagesHistorySchema(),
      handler: async (req, reply) => {

        const { limit, direction, platform, messageTypes, startAt, endAt, tags, status, pageToken } = req.query as TGetWhatsAppMessageHistoryParams;
        try {
          const results = await getMessageHistory({
            limit, direction, platform, messageTypes, startAt, endAt, tags, status, pageToken
          })
          return reply.status(200).send({
            success: true,
            message: 'Messages history fetched successfully',
            results,
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error.response.data)
        }
      }
    })
  }
}


function messagesHistorySchema() {
  return {
    summary: 'get messages history',
    description: 'get messages history',
    tags: ['marketing'],
    consumes: ['application/json'],
    produces: ['application/json'],
    // querystring
    querystring: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          items: {
            type: 'object',
            properties: {
              limit: { type: 'number' },
              direction: { type: 'string' },
              platform: { type: 'string' },
              messageTypes: { type: 'array' },
              startAt: { type: 'string' },
              endAt: { type: 'string' },
              tags: { type: 'array' },
              status: { type: 'array' },
              pageToken: { type: 'string' },
            },
            required: ['limit', 'direction', 'platform', 'messageTypes', 'startAt', 'endAt', 'tags', 'status'],
          }
        },
      },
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