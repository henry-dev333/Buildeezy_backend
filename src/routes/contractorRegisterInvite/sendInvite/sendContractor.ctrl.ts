import type { EntityManager, MoreThan } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import {
  ContractorTempData,
  TEMP_CONTRACTOR_STATUS,
} from "../../../database/entity/ContractorTempData";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { User, USER_TYPE } from "../../../database/entity/User";
import { generateSecureToken } from "../../../domain/token/accessToken";
import { sendMail, TEMPLATES } from "../../../services/mail";
import { config } from "../../../domain/token/key";

export { registerContractorController };

function registerContractorController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/user/contractors",
      schema: contractorSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;

          if(req.authorizedUserType !== USER_TYPE.CLIENT){
            return reply.status(403).send({
              errors: [{
                title: 'Forbidden',
                detail: 'Only client users can create contractors',
              }]
            });
          }

          const { firstName, lastName, email, phone, city, country } = req.body.data;

          // Find user by email OR phone
          const existingUser = await entityManager
            .getRepository(User)
            .createQueryBuilder("user")
            .where("user.email = :email", { email: email.toLowerCase() })
            .orWhere("user.phoneNumber = :phone", { phone })
            .getOne();

          if (existingUser) {
            if (existingUser.email.toLowerCase() === email.toLowerCase()) {
              return reply.status(400).send({
                errors: [
                  {
                    title: "Email Taken",
                    detail: `Email "${email}" is already registered`,
                  },
                ],
              });
            }

            if (existingUser.phoneNumber === phone) {
              return reply.status(400).send({
                errors: [
                  {
                    title: "Phone Number Taken",
                    detail: `Phone "${phone}" is already registered`,
                  },
                ],
              });
            }
          }

          const contractor = await entityManager
            .getRepository(ContractorTempData)
            .findOne({
              where: {
                email: email.toLowerCase(),
                status: TEMP_CONTRACTOR_STATUS.PENDING,
              },
              order: {
                createdAt: "DESC",
              },
            });

          if (contractor) {
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            if (contractor.createdAt > sevenDaysAgo) {
              // Still within 7 days → prevent duplicate invite
              return reply.status(400).send({
                errors: [
                  {
                    title: "Duplicate Invitation",
                    detail: `An invitation was already sent to "${email}" within the last 7 days.`,
                  },
                ],
              });
            } else {
              // Expired → mark as expired before creating new one
              contractor.status = TEMP_CONTRACTOR_STATUS.EXPIRED;
              await entityManager.save(contractor);
            }
          }

          // Generate temporary password and token
          const invitationToken = generateSecureToken(32);
          const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

          // Create temporary contractor record
          const tempContractor = entityManager.create(ContractorTempData, {
            firstName,
            lastName,
            email: email.toLowerCase(),
            phone,
            city: city,
            country: country,
            invitedByUserId: userId,
            token: invitationToken,
            expiresAt,
            status: TEMP_CONTRACTOR_STATUS.PENDING,
          });

          await entityManager.save(tempContractor);

          const registrationLink = `${config.frontedURL}/register?token=${invitationToken}`;

          await sendMail({
            identifier: TEMPLATES.CONTRACTORINVITATION,
            to: email,
            subject: "You have been invited as a contractor",
            data: {
              name: `${firstName} ${lastName}`,
              invitedBy: `${req.authorizedUserFirstName} ${req.authorizedUserLastName}`,
              registrationLink: registrationLink,
            },
          });

          return reply.status(201).send({
            success: true,
            data: {
              id: tempContractor.id,
              email: tempContractor.email,
              message: "Contractor invitation sent successfully",
            },
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
          return reply.status(400).send({
            errors: [
              {
                title: "Bad Request",
                detail: error.message,
              },
            ],
          });
        }
      },
    });
  };
}

function contractorSchema() {
  return {
    summary: "Contractor send register invitation",
    description: "Contractor send register invitation by client user.",
    tags: ["contractors invitation"],
    body: jsonApi.object({
      properties: {
        data: {
          type: "object",
          properties: {
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string", format: "email" },
            phone: { type: "string" },
            country: { type: "string" },
            city: { type: "string" },
          },
          required: ['firstName','lastName', 'email', 'phone', 'country','city']
        },
      },
      required: ["data"],
    } as const),
    response: {
      201: {
        description: "Contractor invitation sent successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                id: { type: "number" },
                email: { type: "string", format: "email" },
                message: { type: "string" },
              },
              required: ["id", "email", "message"],
            },
          },
          required: ["success", "data"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
      403: jsonApi.errorResponceWithDynamiceMessage(),
      404: jsonApi.errorResponceWithDynamiceMessage(),
    },
  };
}
