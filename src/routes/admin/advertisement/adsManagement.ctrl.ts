import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { adsManagementStats } from "../../../domain/admin/advertisements";

export function registerAdminAdsManagementController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/admin/ads-management",
      schema: getAdminAdsManagementSchema(),
      handler: async (req, reply) => {
        try {
          const { page = 1, limit = 10 } = req.query as {
            page?: number;
            limit?: number;
          };

          const data = await adsManagementStats({ entityManager })({
            page,
            limit,
          });

          return reply.status(200).send({
            data,
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while fetching advertisement statistics.",
          });
        }
      },
    });
  };
}

function getAdminAdsManagementSchema() {
  return {
    description: "Get advertisement statistics with pagination",
    summary: "Retrieve ads stats and paginated list of advertisements",
    tags: ["admin"],
    security: [{ bearerAuth: [] }],
    consumes: ["application/json"],
    produces: ["application/json"],
    querystring: jsonApi.object({
      properties: {
        page: {
          type: "number",
          default: 1,
          description: "Page number for pagination",
        },
        limit: {
          type: "number",
          default: 10,
          description: "Number of results per page",
        },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
          },
        },
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    },
  };
}
