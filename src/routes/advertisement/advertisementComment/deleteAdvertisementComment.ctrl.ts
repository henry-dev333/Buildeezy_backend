import type { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { deleteAdvertisementComment } from "../../../domain/advertisementComments/deleteComment";

export { registerDeleteCommentController };

function registerDeleteCommentController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "DELETE",
      url: "/user/advertisement/comment/:commentId",
      schema: deleteCommentSchema(),
      handler: async (req, reply) => {
        try {
          const { commentId } = req.params;
          const userId = req.authorizedUserId;

          const result = await deleteAdvertisementComment({ entityManager })({
            userId,
            commentId,
          });

          return reply.status(200).send({
            success: true,
            data: {
              type: "advertisement_comment",
              commentCount: result.commentCount,
              message: result.message,
            },
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
          return reply
            .status(error.message.includes("not found") ? 404 : 400)
            .send({
              errors: [
                {
                  title: error.message.includes("not found")
                    ? "Not Found"
                    : "Bad Request",
                  detail: error.message,
                },
              ],
            });
        }
      },
    });
  };
}

function deleteCommentSchema() {
  return {
    summary: "Delete advertisement comment",
    description: "Deletes a comment on an advertisement",
    tags: ["advertisement"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        commentId: { type: "string", format: "uuid" },
      },
      required: ["commentId"],
    } as const),
    response: {
      200: {
        description: "Comment deleted successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },

            data: {
              type: "object",
              properties: {
                type: jsonApi.type("advertisement_comment"),
                commentCount: { type: "number" },
                message: { type: "string" },
              },
              required: ["type", "message", "commentCount"],
            },
          },
          required: ["success", "data"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
      404: jsonApi.errorResponceWithDynamiceMessage(),
      403: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  };
}
