import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { usersData } from "../../../domain/admin/usersData";

export function registerAdminUsersDataController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/admin/users-data",
      schema: getAdminUsersDataSchema(),
      handler: async (req, reply) => {
        try {
          const { country } = req.query as { country?: string };

          const data = await usersData({ entityManager })(country);

          return reply.status(200).send({
            data,
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while fetching users data.",
          });
        }
      },
    });
  };
}

function getAdminUsersDataSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get users data metrics",
    summary: "Retrieve users data metrics",
    tags: ["admin"],
    consumes: ["application/json"],
    produces: ["application/json"],
    querystring: jsonApi.object({
      properties: {
        country: {
          type: "string",
          description: "Filter market data by country",
        },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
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
