import type { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { Advertisement } from "../../../database/entity/Advertisement";
import { addAdvertisementComment } from "../../../domain/advertisementComments/addComment";

export { registerAddCommentController };

function registerAddCommentController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/user/advertisement/:adId/comment",
      schema: addCommentSchema(),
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

          // Proceed with comment creation
          const result = await addAdvertisementComment({ entityManager })({
            userId,
            advertisementId: adId,
            comment: req.body.data.comment,
          });

          return reply.status(201).send({
            success: true,
            data: {
              type: "advertisement_comment",
              id: result.id,
              comment: result.comment,
              commentCount: result.commentCount,
              createdAt: result.createdAt.toISOString(),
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

function addCommentSchema() {
  return {
    summary: "Add comment to advertisement",
    description: "Adds a comment to the specified advertisement",
    tags: ["advertisement"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        adId: { type: "string", format: "uuid" },
      },
      required: ["adId"],
    } as const),
    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type("create_comment"),
            comment: { type: "string", minLength: 1, maxLength: 1000 },
          },
          required: ["comment"],
        }),
      },
      required: ["data"],
    }),
    response: {
      201: {
        description: "Comment added successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                type: jsonApi.type("advertisement_comment"),
                id: { type: "string" },
                comment: { type: "string" },
                commentCount: { type: "number" },
                createdAt: { type: "string", format: "date-time" },
                message: { type: "string" },
              },
              required: [
                "type",
                "id",
                "comment",
                "message",
                "createdAt",
                "commentCount",
              ],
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
