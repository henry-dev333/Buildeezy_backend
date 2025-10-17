import { EntityManager } from "typeorm";
import { approveAds, findAdsById } from "../../../domain/admin/advertisements";
import { findUserById } from "../../../domain/admin/findUsers";
import { findUsersByAudienceTypes } from "../../../domain/user/findUser";
import { AppFastifyInstance, authorizedRoute } from "../../../openapi";
import { sendWhatsAppAlertToMultipleUsers } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export { registerApproveAdsController };

function registerApproveAdsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "PUT",
      url: "/admin/:adsId/approve-ad",
      schema: approveAdsSchema(),
      handler: async (req, reply) => {
        try {
          const { adsId: targetAdsId } = req.params;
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
                  title: "You must be an admin to approve advertisements",
                },
              ],
            });
          }

          // Verify the target advertisement exists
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

          // Approve the advertisement (Update its status to "approved")
          await approveAds({ entityManager })(targetAds.id);

          // find all users with the audience types
          const userTypes = targetAds.audience.map((audience) => audience);
          
          const users = await findUsersByAudienceTypes({ entityManager })({
            userTypes,
          }).getMany();

          // send notification to all users after ads approval
          await sendWhatsAppAlertToMultipleUsers("GENERAL_NOTIFICATION", users.map((user) => ({
            phoneNumber: user.phoneNumber,
            receiverName: `${user.firstName} ${user.lastName || ""}`.trim(), // receiver_name
            appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/dashboard/view/${targetAds.id}`,
          })));
          
          // Return success message
          return reply.status(200).send({
            message: `Advertisement with ID ${targetAdsId} has been approved successfully.`,
          });
        } catch (error) {
          console.error("Error approving the advertisement:", error);
          return reply.status(500).send({
            errors: [
              {
                detail:
                  "An unexpected error occurred while approving the advertisement",
                title: "Internal Server Error",
              },
            ],
          });
        }
      },
    });
  };
}

function approveAdsSchema() {
  return {
    description: "Approve an advertisement",
    summary: "Set an ad status to approved to make it visible on the platform",
    tags: ["admin"],
    security: [{ bearerAuth: [] }],
    consumes: ["application/json"],
    produces: ["application/json"],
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
            description: "Success message stating that the ad is approved",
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
