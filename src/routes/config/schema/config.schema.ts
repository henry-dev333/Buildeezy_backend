import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function getConfigByIdSchema() {
  return {
    tags: ["config"],
    security: [{ bearerAuth: [] }],
    description: "Get config by ID.",
    params: jsonApi.object({
      properties: { id: { type: "string", format: "uuid" } },
      required: ["id"],
    }),
    response: {
      200: jsonApi.object({
        properties: { config: { type: "object" } },
        required: ["config"],
      } as const),
      404: jsonApi.object({
        properties: { error: { type: "string" }, message: { type: "string" } },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function getConfigByKeySchema() {
  return {
    tags: ["config"],
    security: [{ bearerAuth: [] }],
    description: "Get config by key.",
    params: jsonApi.object({
      properties: { key: { type: "string" } },
      required: ["key"],
    }),
    response: {
      200: jsonApi.object({
        properties: { config: { type: "object" } },
        required: ["config"],
      } as const),
      404: jsonApi.object({
        properties: { error: { type: "string" }, message: { type: "string" } },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function listConfigsSchema() {
  return {
    tags: ["config"],
    security: [{ bearerAuth: [] }],
    description: "List all configs.",
    response: {
      200: jsonApi.object({
        properties: { configs: { type: "array", items: { type: "object" } } },
        required: ["configs"],
      } as const),
    },
  };
}

export function createConfigSchema() {
  return {
    tags: ["config"],
    security: [{ bearerAuth: [] }],
    description: "Create a new config.",
    body: jsonApi.object({
      properties: {
        key: { type: "string" },
        value: { type: "string" },
        description: { type: "string" },
        is_public: { type: "boolean" },
      },
      required: ["key", "value"],
    }),
    response: {
      200: jsonApi.object({
        properties: { config: { type: "object" } },
        required: ["config"],
      } as const),
      400: jsonApi.object({
        properties: { error: { type: "string" }, message: { type: "string" } },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function updateConfigSchema() {
  return {
    tags: ["config"],
    security: [{ bearerAuth: [] }],
    description: "Update a config by ID.",
    params: jsonApi.object({
      properties: { id: { type: "string", format: "uuid" } },
      required: ["id"],
    }),
    body: jsonApi.object({
      properties: {
        key: { type: "string" },
        value: { type: "string" },
        description: { type: "string" },
        is_public: { type: "boolean" },
      },
      required: [],
    }),
    response: {
      200: jsonApi.object({
        properties: { config: { type: "object" } },
        required: ["config"],
      } as const),
      400: jsonApi.object({
        properties: { error: { type: "string" }, message: { type: "string" } },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function deleteConfigSchema() {
  return {
    tags: ["config"],
    security: [{ bearerAuth: [] }],
    description: "Delete a config by ID.",
    params: jsonApi.object({
      properties: { id: { type: "string", format: "uuid" } },
      required: ["id"],
    }),
    response: {
      200: jsonApi.object({
        properties: { success: { type: "boolean" } },
        required: ["success"],
      } as const),
      400: jsonApi.object({
        properties: { error: { type: "string" }, message: { type: "string" } },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function getUsdExchangeRatesSchema() {
  return {
    tags: ["config"],
    security: [{ bearerAuth: [] }],
    description: "Get USD exchange rates (cached, updates every 12 hours).",
    response: {
      200: jsonApi.object({
        properties: { config: { type: "object" } },
        required: ["config"],
      } as const),
      400: jsonApi.object({
        properties: { error: { type: "string" }, message: { type: "string" } },
        required: ["error", "message"],
      } as const),
    },
  };
}
