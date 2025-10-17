// Add this new controller for searching users including temp contractors

import { EntityManager, Like } from "typeorm";
import { AppFastifyInstance, authorizedRoute } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { User, USER_TYPE } from "../../../database/entity/User";
import {
  ContractorTempData,
  TEMP_CONTRACTOR_STATUS,
} from "../../../database/entity/ContractorTempData";
import { maskEmail } from "../../../utility/commonFunction";

export { registerSearchUserController };

function registerSearchUserController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/user",
      schema: searchUserSchema(),
      handler: async (req, reply) => {
        try {
          const { query, includeTempContractors, masked } = req.query;

          let users = [];

          if (query) {
            // Search regular users
            users = await entityManager
              .createQueryBuilder(User, "user")
              .where(
                "user.firstName LIKE :query OR user.lastName LIKE :query OR user.email LIKE :query",
                { query: `%${query}%` }
              )
              .getMany();
          } else {
            // Get all users if no query
            users = await entityManager.getRepository(User).find({
              take: 50,
              order: { createdAt: "DESC" },
            });
          }

          let responseData = users.map((user) => ({
            id: user.id,
            label: `${user.firstName} ${user.lastName}`,
            avatar: user.avatar,
            category: user.jobTypePreference,
            email: masked ? maskEmail(user.email) : user.email,
            isTemporary: false,
          }));

          // Include temp contractors if requested and user is client
          if (
            includeTempContractors &&
            req.authorizedUserType === USER_TYPE.CLIENT
          ) {
            let tempContractorQuery = entityManager
              .getRepository(ContractorTempData)
              .createQueryBuilder("temp")
              .where("temp.invitedByUserId = :userId", {
                userId: req.authorizedUserId,
              })
              .andWhere("temp.status = :status", {
                status: TEMP_CONTRACTOR_STATUS.PENDING,
              });

            if (query) {
              tempContractorQuery = tempContractorQuery.andWhere(
                "(temp.firstName LIKE :query OR temp.lastName LIKE :query OR temp.email LIKE :query)",
                { query: `%${query}%` }
              );
            }

            const tempContractors = await tempContractorQuery
              .orderBy("temp.createdAt", "DESC")
              .getMany();

            const tempContractorData = tempContractors.map((contractor) => ({
              id: contractor.id, // Use number ID
              label: `${contractor.firstName} ${contractor.lastName} (Pending)`,
              avatar: null,
              category: "contractor",
              email: contractor.email,
              isTemporary: true,
              tempContractorId: contractor.id,
              city: contractor.city,
              country: contractor.country,
              phone: contractor.phone,
            }));

            // Put temp contractors first in the list
            responseData = [...tempContractorData, ...responseData];
          }

          return reply.status(200).send({
            data: responseData,
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
          return reply.status(500).send({
            errors: [
              {
                title: "Internal Server Error",
                detail: "Failed to search users",
              },
            ],
          });
        }
      },
    });
  };
}

function searchUserSchema() {
  return {
    description: "Search users including temporary contractors",
    summary: "Search users including temporary contractors",
    tags: ["User"],
    consumes: ["application/json"],
    produces: ["application/json"],

    querystring: jsonApi.object({
      properties: {
        query: {
          type: "string",
          minLength: 0,
        },
        masked: {
          type: "string",
          minLength: 0,
        },
        includeTempContractors: {
          type: "boolean",
          default: false,
        },
      },
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: {
                  oneOf: [{ type: "number" }, { type: "string" }],
                },
                label: { type: "string" },
                avatar: { type: "string", nullable: true },
                category: { type: "string", nullable: true },
                email: { type: "string" },
                isTemporary: { type: "boolean" },
                tempContractorId: { type: "number", nullable: true },
                city: { type: "string", nullable: true },
                country: { type: "string", nullable: true },
                phone: { type: "string", nullable: true },
              },
              required: ["id", "label", "email", "isTemporary"],
            },
          },
        },
        required: ["data"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  };
}
