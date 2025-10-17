import { jsonApi } from "../../../utility/fastify-json-api-schema";

// Create Room Schema
export function createPubnubRoomSchema() {
  return {
    tags: ["pubnub"],
    description: "Create a PubNub room (channel) and add two users as members.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        roomName: { type: "string" },
        user1: { type: "string" },
        user2: { type: "string" },
      },
      required: ["roomName", "user1", "user2"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          roomName: { type: "string" },
          members: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: ["roomName", "members"],
      } as const),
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

// Get Room Schema
export function getPubnubRoomSchema() {
  return {
    tags: ["pubnub"],
    description: "Get PubNub room info and member tokens by room name.",
    security: [{ bearerAuth: [] }],
    params: jsonApi.object({
      properties: {
        roomName: { type: "string" },
      },
      required: ["roomName"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          roomName: { type: "string" },
          members: {
            type: "array",
            items: jsonApi.object({
              properties: {
                uuid: { type: "string" },
                token: { type: "object" },
              },
              required: ["uuid", "token"],
            }),
          },
        },
        required: ["roomName", "members"],
      } as const),
      404: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

// Get all rooms schema
export function getPubnubRoomsSchema() {
  return {
    tags: ["pubnub"],
    description: "Get PubNub room names for requested user.",
    security: [{ bearerAuth: [] }],
    response: {
      200: jsonApi.object({
        properties: {
          channels: {
            type: "array",
            items: { type: "string" },
          }
        },
        required: ["channels"],
      } as const),
      404: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    }
  }
}
