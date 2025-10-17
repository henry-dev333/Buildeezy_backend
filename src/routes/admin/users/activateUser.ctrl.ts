import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { findUserById } from "../../../domain/admin/findUsers";
import { activateUser } from "../../../domain/admin/activateUser";

export { registerActivateUserController };

function registerActivateUserController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "PUT",
      url: "/admin/:userId/activate-user",
      schema: activateUserSchema(),
      handler: async (req, reply) => {
        try {
          const { userId: targetUserId } = req.params;
          const requestingUserId = req.authorizedUserId;

          // Verify the requesting user is an admin
          const requestingUser = await findUserById({ entityManager })(
            requestingUserId
          );
          if (!requestingUser || requestingUser.userType !== "admin") {
            return reply.status(403).send({
              errors: [
                {
                  detail: "Access forbidden",
                  title: "You must be an admin to perform this action",
                },
              ],
            });
          }

          // Verify the target user exists
          const targetUser = await findUserById({ entityManager })(
            targetUserId
          );
          if (!targetUser) {
            return reply.status(404).send({
              errors: [
                {
                  detail: "User not found",
                  title: "Target user not found",
                },
              ],
            });
          }

          // Activate the target user (Update their status)
          await activateUser({ entityManager })({
            userId: targetUser.id,
            isVerified: true
          });

          // Return success message
          return reply.status(200).send({
            message: `User with ID ${targetUserId} has been successfully activated.`,
          });
        } catch (error) {
          console.error("Error activating a user:", error);
          return reply.status(500).send({
            errors: [
              {
                detail:
                  "An unexpected error occurred while activating the user",
                title: "Server Error",
              },
            ],
          });
        }
      },
    });
  };
}

function activateUserSchema() {
  return {
    description: "Activate a user",
    summary: "Enable a user to access the platform",
    tags: ["admin"],
    security: [{ bearerAuth: [] }],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        userId: {
          type: "number",
        },
      },
      required: ["userId"],
    } as const),
    response: {
      401: authorizedRoute.unauthorizedResponse(),
      403: jsonApi.errorResponse("Access forbidden"),
      404: jsonApi.errorResponse("User not found"),
      200: jsonApi.object({
        properties: {
          message: { type: "string", description: "Success message" },
        },
        required: ["message"],
      } as const),
      500: jsonApi.object({
        properties: {
          errors: { type: "object" },
        },
        required: ["errors"],
      } as const),
    } as const,
  };
}
