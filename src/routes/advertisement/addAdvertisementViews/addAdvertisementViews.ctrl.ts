import type { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { addAdvertisementView } from "../../../domain/advertisementViews/addView";
import { Advertisement } from "../../../database/entity/Advertisement";

export { registerAddViewController };

function registerAddViewController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/user/advertisement/:adId/view",
      schema: addViewSchema(),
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

          const result = await addAdvertisementView({ entityManager })(
            userId,
            adId
          );

          return reply.status(200).send({
            success: true,
            data: {
              type: "advertisement_view",
              viewCount: result.viewCount,
              message: result.message,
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

function addViewSchema() {
  return {
    summary: "Record advertisement view",
    description: "Records a view of an advertisement by a user",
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
        description: "View recorded successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                type: jsonApi.type("advertisement_view"),
                viewCount: { type: "number" },
                message: { type: "string" },
              },
              required: ["type", "viewCount", "message"],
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
