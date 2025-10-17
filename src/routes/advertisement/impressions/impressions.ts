import type { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { findUser } from "../../../domain/user/findUser";
import { AdvertisementImpression } from "../../../database/entity/AdvertisementImpression";
import { Advertisement } from "../../../database/entity/Advertisement";

export { registerImpressionController };

function registerImpressionController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/user/advertisements/:adId/impression",
      schema: addImpressionSchema(),
      handler: async (req, reply) => {
        try {
          const { adId } = req.params;
          const userId = req.authorizedUserId;

          // Verify advertisement exists first
          const adExists = await entityManager.exists(Advertisement, {
            where: { id: adId },
          });

          if (!adExists) {
            return reply.status(404).send({
              errors: [
                {
                  title: "Advertisement not found",
                  detail: "The specified advertisement does not exist",
                },
              ],
            });
          }

          // Check if impression already exists for this user and ad
          const existingImpression = await entityManager.findOne(AdvertisementImpression, {
            where: {
              advertisementId: adId,
              userId: userId,
            },
          });

          let message: string;
          let alreadyTracked: boolean;

          if (!existingImpression) {
            // Create new impression
            const impression = entityManager.create(AdvertisementImpression, {
              advertisementId: adId,
              userId: userId,
            });
            await entityManager.save(impression);

            message = "Impression tracked successfully";
            alreadyTracked = false;
          } else {
            message = "Impression already tracked for this user";
            alreadyTracked = true;
          }

          // Get total impression count for this ad
          const impressionCount = await entityManager.count(AdvertisementImpression, {
            where: { advertisementId: adId },
          });

          return reply.status(200).send({
            success: true,
            data: {
              type: "advertisement_impression",
              impressionCount: impressionCount,
              message: message,
              alreadyTracked: alreadyTracked,
            },
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
          return reply.status(400).send({
            errors: [
              {
                title: "Something went wrong",
                detail: error?.message,
              },
            ],
          });
        }
      },
    });
  };
}

function addImpressionSchema() {
  return {
    summary: "Record advertisement impression",
    description: "Records an impression of an advertisement by a user",
    tags: ["advertisement"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        adId: { type: "string", format: "uuid" },
      },
      required: ["adId"],
    } as const),
    response: {
      200: {
        description: "Impression recorded successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                type: jsonApi.type("advertisement_impression"),
                impressionCount: { type: "number" },
                message: { type: "string" },
                alreadyTracked: { type: "boolean" },
              },
              required: ["type", "impressionCount", "message", "alreadyTracked"],
            },
          },
          required: ["success", "data"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
      404: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  };
}