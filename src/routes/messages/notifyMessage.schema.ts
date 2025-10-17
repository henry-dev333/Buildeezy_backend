import { jsonApi } from "../../utility/fastify-json-api-schema";


export function createNotifyMessagesSchema() {
    return {
      tags: ["pubnub"],
      description: "Create a PubNub room (channel) and add two users as members.",
      security: [{ bearerAuth: [] }],
      body: jsonApi.object({
        properties: {
          fromUser: { type: "number" },
          toUser: { type: "number" },
          content: { type: "string" },
        },
        required: ["fromUser", "toUser", "content"],
      }),
      response: {
        204: jsonApi.emptyResponse('Bid posted successfully'),
        400: jsonApi.object({
          properties: {
            error: { type: "string" },
            message: { type: "string" },
          },
          required: ["error", "message"],
        } as const),
      },
    };
  }