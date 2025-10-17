import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { findUserById } from "../../../domain/admin/findUsers";
import { flagAds, findAdsById } from "../../../domain/admin/advertisements";

export { registerFlagAdsController };

function registerFlagAdsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "PUT",
      url: "/admin/:adsId/flag-ad",
      schema: flagAdsSchema(),
      handler: async (req, reply) => {
        try {
          const { adsId: targetAdsId } = req.params;
          const requestingUserId = req.authorizedUserId;

          // Verify that the requesting user is an admin
          const requestingUser = await findUserById({ entityManager })(
            requestingUserId
          );
          if (!requestingUser || requestingUser.userType !== "admin") {
            return reply.status(403).send({
              errors: [
                {
                  detail: "Access forbidden",
                  title: "You must be an admin to flag advertisements",
                },
              ],
            });
          }

          // Verify that the target advertisement exists
          const targetAds = await findAdsById({ entityManager })(targetAdsId);
          if (!targetAds) {
            return reply.status(404).send({
              errors: [
                {
                  detail: "Advertisement not found",
                  title: "The specified advertisement does not exist",
                },
              ],
            });
          }

          // Flag the advertisement (Update its status to "FLAGGED")
          await flagAds({ entityManager })(targetAds.id);

          // Return success message
          return reply.status(200).send({
            message: `Advertisement with ID ${targetAdsId} has been flagged successfully.`,
          });
        } catch (error) {
          console.error("Error flagging the advertisement:", error);
          return reply.status(500).send({
            errors: [
              {
                detail:
                  "An unexpected error occurred while flagging the advertisement",
                title: "Internal Server Error",
              },
            ],
          });
        }
      },
    });
  };
}

function flagAdsSchema() {
  return {
    description: "Flag an advertisement",
    summary: "Set the advertisement status to flagged for further review",
    tags: ["admin"],
    consumes: ["application/json"],
    produces: ["application/json"],
    security: [{ bearerAuth: [] }],

    params: jsonApi.object({
      properties: {
        adsId: {
          type: "string",
        },
      },
      required: ["adsId"],
    } as const),
    response: {
      401: authorizedRoute.unauthorizedResponse(),
      403: jsonApi.errorResponse("Access forbidden"),
      404: jsonApi.errorResponse("Advertisement not found"),
      200: jsonApi.object({
        properties: {
          message: {
            type: "string",
            description: "Success message stating that the ad is flagged",
          },
        },
        required: ["message"],
      } as const),
      500: jsonApi.object({
        properties: {
          errors: { type: "object", description: "Error details" },
        },
        required: ["errors"],
      } as const),
    } as const,
  };
}
