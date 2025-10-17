import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function generateTokenSchema() {
  return {
    tags: ["stream"],
    description: "Generate a token for stream user.",
    security: [{ bearerAuth: [] }],
    response: {
      200: jsonApi.object({
        properties: {
          token: { type: "string" },
        },
        required: ["token"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function createLiveStreamChannelSchema() {
  return {
    tags: ["stream"],
    description: "Create a new live stream channel.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        startDate: { type: "string", format: "date-time" },
        title: { type: "string" },
      },
      required: ["startDate", "title"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          streamRoom: { type: "object" },
          chatRoom: { type: "object" },
        },
        required: ["streamRoom", "chatRoom"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function createChatRoomSchema() {
  return {
    tags: ["stream"],
    description: "Create a new chat room.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        userIds: { type: "array", items: { type: "string" } },
        roomName: { type: "string" },
      },
      required: ["userIds", "roomName"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          chatRoom: { type: "object" },
        },
        required: ["chatRoom"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}
