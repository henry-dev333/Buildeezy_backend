import type { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import {
  ContractorTempData,
  TEMP_CONTRACTOR_STATUS,
} from "../../../database/entity/ContractorTempData";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { USER_TYPE } from "../../../database/entity/User";

export { registerGetContractorByTokenController };

function registerGetContractorByTokenController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/contractors/complete-registration",
      schema: getContractorByTokenSchema(),
      handler: async (req, reply) => {
        try {
          const { token } = req.query as { token: string };

          if (!token) {
            return reply.status(400).send({
              errors: [
                {
                  title: "Missing Token",
                  detail: "Token query parameter is required",
                },
              ],
            });
          }

          // Find invitation by token
          const invitation = await entityManager.findOne(ContractorTempData, {
            where: { token },
            relations: {
              invitedBy: true,
            },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
              city: true,
              country: true,
              status: true,
              expiresAt: true,
              invitedByUserId: true,
              invitedBy: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          });

          if (
            !invitation ||
            invitation?.status === TEMP_CONTRACTOR_STATUS.EXPIRED
          ) {
            return reply.status(404).send({
              errors: [
                {
                  title: "Not Found",
                  detail: "Invitation not found or expired",
                },
              ],
            });
          }

          // Check if invitation is expired
          if (new Date() > invitation.expiresAt) {
            invitation.status = TEMP_CONTRACTOR_STATUS.EXPIRED;
            await entityManager.save(invitation);
            return reply.status(400).send({
              errors: [
                {
                  title: "Expired Invitation",
                  detail: "This invitation has expired",
                },
              ],
            });
          }

          return reply.status(200).send({
            success: true,
            data: {
              id: invitation.id,
              type: "contractor_invitation_response",
              firstName: invitation.firstName,
              lastName: invitation.lastName,
              email: invitation.email,
              phone: invitation.phone,
              city: invitation.city,
              country: invitation.country,
              invitedByUserId: invitation.invitedByUserId,
              invitedByFullInfo: invitation.invitedBy,
              userType: USER_TYPE.CONTRACTER,
              expiresAt: invitation.expiresAt.toISOString(),
            },
          });
        } catch (error) {
          console.error("Error fetching contractor invitation:", error);
          return reply.status(500).send({
            errors: [
              {
                title: "Internal Server Error",
                detail: "Failed to fetch contractor invitation",
              },
            ],
          });
        }
      },
    });
  };
}

function getContractorByTokenSchema() {
  return {
    summary: "Get contractor invitation by token",
    description:
      "Retrieve contractor invitation details using the invitation token.",
    tags: ["contractors invitation"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        token: { type: "string", format: "uuid" },
      },
    } as const),

    response: {
      200: {
        description: "Contractor invitation details",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                id: { type: "number" },
                type: { type: "string" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                email: { type: "string", format: "email" },
                phone: { type: "string" },
                city: { type: "string" },
                country: { type: "string" },
                userType: { type: "string" },
                invitedByUserId: { type: "number" },
                invitedByFullInfo: {
                  type: "object",
                  properties: {
                    id: { type: "number" },
                    firstName: { type: "string" },
                    lastName: { type: "string" },
                  },
                },
                expiresAt: { type: "string", format: "date-time" },
              },
              required: [
                "id",
                "type",
                "firstName",
                "lastName",
                "email",
                "phone",
                "city",
                "country",
                "expiresAt",
                "invitedByUserId",
              ],
            },
          },
          required: ["success", "data"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
      404: jsonApi.errorResponceWithDynamiceMessage(),
      500: jsonApi.errorResponceWithDynamiceMessage(),
    },
  };
}
