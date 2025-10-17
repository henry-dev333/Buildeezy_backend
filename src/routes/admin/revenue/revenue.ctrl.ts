import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import AdminService from "../../../domain/admin/revenue";

export function registerAdminRevenueController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/admin/revenue",
      schema: getAdminRevenueSchema(),
      handler: async (req, reply) => {
        try {
          // Extract `country` query param
          const { startDate, endDate,country, page, limit, keyword } =
            req.query as {
              startDate?: string;
              endDate?: string;
              country?: string;
              page?: number;
              limit: number;
              keyword: string;
            };

          // Call the revenueData function with the optional country filter
          const data =await  AdminService.getRevenueData(
            startDate, // string
            endDate, // string
            entityManager, // EntityManager
            page,
            limit,
            country,
            keyword
          );
          // Return the response
          return reply.status(200).send({
            data,
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while fetching revenue data.",
          });
        }
      },
    });
  };
}

function getAdminRevenueSchema() {
  return {
    description: "Get revenue data",
    summary: "Retrieve revenue metrics",
    tags: ["admin"],
    security: [{ bearerAuth: [] }],
    consumes: ["application/json"],
    produces: ["application/json"],
    querystring: jsonApi.object({
      properties: {
        startDate: { type: 'string', format: 'date' }, // or type: 'string'
        endDate: { type: 'string', format: 'date' },
        country: { type: 'string' },
        page: { type: 'integer', minimum: 1 },
        limit: { type: 'integer', minimum: 1 },
        keyword: { type: 'string' }
      },
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
          },
        },
        required: ["data"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}
