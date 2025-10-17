import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function listCataloguesSchema() {
  return {
    tags: ["admin", "catalogue"],
    description: "List all catalogues with pagination and filtering options",
    security: [{ bearerAuth: [] }],
    querystring: jsonApi.object({
      properties: {
        page: { type: "integer", minimum: 1, default: 1 },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        country: { type: "string", nullable: true },
        keyword: { type: "string", nullable: true },
      },
    }),
    response: {
      200: jsonApi.object({
        properties: {
          total: { type: "integer" },
          totalPages: { type: "integer" },
          currentPage: { type: "integer" },
          catalogues: {
            type: "array",
            items: jsonApi.object({
              properties: {
                id: { type: "integer" },
                title: { type: "string" },
                description: { type: "string" },
                price: { type: "number" },
                promotionPrice: { type: "number", nullable: true },
                market: { type: "string" },
                category: { type: "string" },
                type: { type: "string" },
                vendor: {
                  type: "object",
                },
                listedDate: { type: "string" },
                buildeezyPoint: { type: "integer" },
              },
              required: [
                "id",
                "title",
                "description",
                "price",
                "market",
                "category",
                "type",
                "vendor",
                "listedDate",
                "buildeezyPoint",
              ],
            } as const),
          },
        },
        required: ["total", "totalPages", "currentPage", "catalogues"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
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
