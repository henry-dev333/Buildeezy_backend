import type { EntityManager } from "typeorm";
import { createAd } from "../../../domain/advertisement/createAd";
import { findOneOrFailCreatedAd } from "../../../domain/advertisement/findAd";
import { findUser } from "../../../domain/user/findUser";
import { AppFastifyInstance, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { buildAdResource } from "../../resources/advertisement";

export { registerCreateAdController };

function registerCreateAdController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/user/advertisement",
      schema: createAdSchema(),
      handler: async (req, reply) => {
        try {
          const { type: _type, ...payload } = req.body.data;

          const user = await findUser({ entityManager })(req.authorizedUserId);

          const ad = await createAd({ entityManager })({
            userId: user.id,
            payload,
          });
          console.log("🚀 ~ handler: ~ ad:", ad);

          const createdAd = await findOneOrFailCreatedAd({ entityManager })({
            userId: user.id,
            adId: ad.id,
          });

          const responseData = {
            ...buildAdResource(createdAd, true),
          };

          console.log("🚀 ~ handler: ~ responseData:", responseData);
          return reply.status(201).send({
            data: responseData,
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
        }
      },
    });
  };
}

function createAdSchema() {
  return {
    summary: "Create a new advertisement",
    description: "Create a new advertisement with the provided details",
    tags: ["advertisement"],
    consumes: ["application/json"],
    produces: ["application/json"],

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type("create_advertisement"),
            adType: { type: "string" },
            businessName: { type: "string" },
            headline: { type: "string" },
            description: { type: "string" },
            duration: { type: "string" },
            expireAt: { type: "string" },
            startAt: { type: "string" },
            webinar: {
              type: "object",
              properties: {
                id: { type: "string" },
              },
            },
            totalDays: { type: "number" },
            totalBudget: { type: "number" },
            totalServiceFees: { type: "number" },
            audience: {
              type: "array",
              items: {
                type: "string",
                enum: ["contractor", "specialist", "vendor", "client"],
              },
            },
            professionalType: {
              type: "array",
              items: {
                type: "string",
              },
            },
            documents: {
              type: "array",
              items: {
                type: "string",
              },
            },
            url: { type: "string" },
            logo: { type: "string" },
            banner: { type: "string" },
            theme: { type: "string" },
            font: { type: "string" },
            approach: { type: "string" },
            highlightReview: { type: "string" },
            callToAction: { type: "string" },
            displayOnDashboard: { type: "boolean" },
            faq: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "number" },
                  userId: { type: "number" },
                  question: { type: "string" },
                  answer: { type: "string" },
                  displayOrder: { type: "number" },
                },
              },
            },
          },
          required: ["type"],
        }),
      },
      required: ["data"],
    }),

    response: {
      201: {
        description: "Job created successfully",
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref("Ad")],
            },
          },
          required: ["data"],
        } as const),
      },
      400: jsonApi.validationErrorResponse(),
    } as const,
  };
}
