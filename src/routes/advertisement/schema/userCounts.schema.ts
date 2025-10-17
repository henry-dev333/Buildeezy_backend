// controllers/advertisement/docs/userCounts.schema.ts
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function getUserCountsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get user counts for ad targeting",
    summary: "Retrieve user counts by audience type and professional types",
    tags: ["advertisement"],
    consumes: ["application/json"],
    produces: ["application/json"],
    body: jsonApi.object({
      properties: {
        audienceTypes: {
          type: "array",
          items: { type: "string" },
          description: "Array of audience types (client, contractor, specialist, vendor)",
        },
        professionalTypes: {
          type: "array",
          items: { type: "string" },
          description: "Optional array of professional type IDs",
        },
        country: {
          type: "string",
          description: "Optional country filter",
        },
      },
      required: ["audienceTypes"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          total: { type: "number" },
          byType: { 
            type: "object",
            additionalProperties: { type: "number" }
          },
          byProfession: { 
            type: "object",
            additionalProperties: { type: "number" }
          },
          availableCountries: {
            type: "array",
            items: jsonApi.object({
              properties: {
                name: { type: "string" },
                code: { type: "string" },
                userCount: { type: "number" },
              },
              required: ["name", "code", "userCount"],
            } as const),
          },
          selectedCountry: { 
            type: "string" 
          },
        },
        required: ["total", "byType", "byProfession", "availableCountries", "selectedCountry"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    } as const,
  };
}

export function getProfessionalTypesSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get available professional types for selected audience",
    summary: "Retrieve professional types with user counts",
    tags: ["advertisement"],
    consumes: ["application/json"],
    produces: ["application/json"],
    body: jsonApi.object({
      properties: {
        audienceTypes: {
          type: "array",
          items: { type: "string" },
          description: "Array of audience types",
        },
        country: {
          type: "string",
          description: "Optional country filter",
        },
      },
      required: ["audienceTypes"],
    } as const),
    response: {
      200: {
        type: "array",
        items: jsonApi.object({
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            userCount: { type: "number" },
          },
          required: ["id", "name", "userCount"],
        } as const),
      },
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    } as const,
  };
}

export function getUserSummarySchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get user counts summary",
    summary: "Retrieve summary statistics for users",
    tags: ["advertisement"],
    consumes: ["application/json"],
    produces: ["application/json"],
    querystring: jsonApi.object({
      properties: {
        country: {
          type: "string",
          description: "Optional country filter",
        },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          totalUsers: { type: "number" },
          byUserType: { 
            type: "object",
            additionalProperties: { type: "number" }
          },
          topCountries: {
            type: "array",
            items: jsonApi.object({
              properties: {
                name: { type: "string" },
                count: { type: "number" },
              },
              required: ["name", "count"],
            } as const),
          },
          topProfessions: {
            type: "array",
            items: jsonApi.object({
              properties: {
                name: { type: "string" },
                count: { type: "number" },
              },
              required: ["name", "count"],
            } as const),
          },
        },
        required: ["totalUsers", "byUserType", "topCountries", "topProfessions"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    } as const,
  };
}