import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { dashboardData } from "../../../domain/admin/dashboard";

export { registerAdminDashboardController };

function registerAdminDashboardController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/admin/dashboard",
      schema: getAdminDashboard(),
      handler: async (req, reply) => {
        try {
          const { country, startDate, endDate } = req.query as {
            country?: string;
            startDate?: string;
            endDate?: string;
          };

          const data = await dashboardData({ entityManager })(country, startDate, endDate);

          return reply.status(200).send({
            data,
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          return reply.status(500).send({ error: "Internal Server Error" });
        }
      },
    });
  };
}

function getAdminDashboard() {
  return {
    description: "Get dashboard",
    summary: "Get dashboard",
    tags: ["admin"],
    security: [{ bearerAuth: [] }],
    consumes: ["application/json"],
    produces: ["application/json"],
    querystring: jsonApi.object({
      properties: {
        country: {
          type: "string",
        },
        startDate: {
          type: "string",
          format: "date",
        },
        endDate: {
          type: "string",
          format: "date",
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

