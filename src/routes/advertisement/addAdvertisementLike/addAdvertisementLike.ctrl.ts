import type { EntityManager } from "typeorm";
import { AppFastifyInstance, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { toggleLike } from "../../../domain/advertisementLike/addLike";
import { Advertisement } from "../../../database/entity/Advertisement";

export { registerToggleLikeController };

function registerToggleLikeController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/user/advertisement/:adId/toggle-like",
      schema: toggleLikeSchema(),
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

          const result = await toggleLike({ entityManager })(userId, adId);

          return reply.status(200).send({
            success: true,
            data: {
              type: "advertisement_like",
              liked: result.liked,
              likeCount: result.likeCount,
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

function toggleLikeSchema() {
  return {
    summary: "Toggle like on advertisement",
    description: "Like or unlike the specified advertisement",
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
        description: "Advertisement like toggled successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                type: jsonApi.type("advertisement_like"),
                liked: { type: "boolean" },
                likeCount: { type: "number" },
                message: { type: "string" },
              },
              required: ["type", "liked", "likeCount", "message"],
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
