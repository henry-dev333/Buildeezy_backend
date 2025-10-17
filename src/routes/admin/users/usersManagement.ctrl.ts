import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { usersManagementData } from "../../../domain/admin/usersManagement";

export function registerAdminUsersManagementController(
  app: AppFastifyInstance
) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/admin/users-management",
      schema: getAdminUsersManagementSchema(),
      handler: async (req, reply) => {
        try {
          const {
            page = 1,
            limit = 10,
            country,
            keyword,
          } = req.query as {
            page?: number;
            limit?: number;
            country?: string;
            keyword?: string;
          };

          const data = await usersManagementData({ entityManager })({
            page,
            limit,
            country,
            keyword,
          });

          return reply.status(200).send({
            data,
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while fetching users management data.",
          });
        }
      },
    });
  };
}

function getAdminUsersManagementSchema() {
  return {
    description: "Get paginated and filtered user data",
    summary: "Retrieve users with filtering and pagination",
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
        country: {
          type: "string",
          nullable: true,
          description: "Filter users by country",
        },
        keyword: {
          type: "string",
          nullable: true,
          description: "Search by keyword in email, first name, or last name",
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
    },
  };
}
