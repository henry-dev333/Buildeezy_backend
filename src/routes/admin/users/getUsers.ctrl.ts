import { EntityManager } from "typeorm";
import { USER_TYPE } from "../../../database/entity/User";
import { findAdminUsers } from "../../../domain/admin/findUsers";
import { AppFastifyInstance, authorizedRoute, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { buildUserResource } from "../../resources/UserResource";

export { registerAdminUsersController };

function registerAdminUsersController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/admin/users",
      schema: getadminUsers(),
      handler: async (req, reply) => {
        try {
          const { page, pageSize, userType } = req.query;

          const [users, total] = await findAdminUsers({
            entityManager,
          })({
            page,
            pageSize,
            userType,
          }).getManyAndCount();

          const totalPages = Math.ceil(total / pageSize);

          return reply.status(200).send({
            data: users.map((user) => ({
              ...buildUserResource(user),
            })),
            meta: { page, totalPages, totalRecords: total },
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
        }
      },
    });
  };
}

function getadminUsers() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get All users",
    summary: "Get All users",
    tags: ["admin"],
    consumes: ["application/json"],
    produces: ["application/json"],

    querystring: jsonApi.object({
      properties: {
        page: {
          type: "integer",
          default: 1,
        },
        pageSize: {
          type: "integer",
          default: 5,
          maximum: 100,
          minimum: 5,
        },
        userType: {
          type: "string",
          enum: Object.values(USER_TYPE),
        },
      },
      required: ["page", "pageSize"],
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              oneOf: [{ allOf: [ref("User")] }],
            },
          },
          meta: jsonApi.object({
            properties: {
              page: {
                type: "number",
              },
              totalPages: {
                type: "number",
              },
              totalRecords: {
                type: "number",
              },
            },
          } as const),
        },
        required: ["data", "meta"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
    } as const,
  };
}
