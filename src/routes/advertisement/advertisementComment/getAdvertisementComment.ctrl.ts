import type { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { Advertisement } from "../../../database/entity/Advertisement";
import { getAdvertisementComments } from "../../../domain/advertisementComments/getComments";

export { registerGetCommentsController };

function registerGetCommentsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/user/advertisement/:adId/comments",
      schema: getCommentsSchema(),
      handler: async (req, reply) => {
        try {
          const { adId } = req.params;
          const page = parseInt(req.query.page as unknown as string, 10) || 1;
          const limit =
            parseInt(req.query.pageSize as unknown as string, 10) || 20;

          // Validate pagination
          if (page < 1 || limit < 5) {
            return reply.status(400).send({
              errors: [
                {
                  title: "Bad Request",
                  detail:
                    "Invalid pagination parameters. Page must be >= 1 and limit between 5-100",
                },
              ],
            });
          }

          // Verify advertisement exists
          const adExists = await entityManager.exists(Advertisement, {
            where: { id: adId },
          });

          if (!adExists) {
            return reply.status(404).send({
              errors: [
                {
                  title: "Not Found",
                  detail: "Advertisement not found",
                },
              ],
            });
          }

          const {
            comments,
            totalCount,
            page: currentPage,
            totalPages,
            limit: currentLimit,
          } = await getAdvertisementComments({ entityManager })(
            adId,
            page,
            limit
          );

          return reply.status(200).send({
            success: true,
            data: comments.map((comment) => ({
              type: "advertisement_comment",
              id: comment.id,
              advertisementId: comment.advertisementId,
              comment: comment.comment,
              createdAt: comment.createdAt.toISOString(),
              user: {
                id: comment.user.id,
                firstName: comment.user.firstName,
                lastName: comment.user.lastName,
                avatar: comment.user.avatar,
              },
            })),
            meta: {
              totalRecords: totalCount,
              page: currentPage,
              totalPages: totalPages,
              per_page: currentLimit,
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

function getCommentsSchema() {
  return {
    summary: "Get advertisement comments",
    description:
      "Retrieves paginated comments for an advertisement with user information",
    tags: ["advertisement"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        adId: { type: "string", format: "uuid" },
      },
      required: ["adId"],
    } as const),
    querystring: jsonApi.object({
      properties: {
        page: { type: "number", minimum: 1, default: 1 },
        pageSize: { type: "number", minimum: 5, default: 20 },
      },
      required: [],
    } as const),
    response: {
      200: {
        description: "Comments retrieved successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: jsonApi.type("advertisement_comment"),
                  id: { type: "string" },
                  advertisementId: { type: "string" },
                  comment: { type: "string" },
                  createdAt: { type: "string", format: "date-time" },
                  user: {
                    type: "object",
                    properties: {
                      id: { type: "number" },
                      firstName: { type: "string" },
                      lastName: { type: "string" },
                      avatar: { type: "string" },
                    },
                    required: ["id", "firstName", "lastName"],
                  },
                },
                required: [
                  "type",
                  "id",
                  "advertisementId",
                  "comment",
                  "createdAt",
                  "user",
                ],
              },
            },
            meta: jsonApi.object({
              properties: {
                page: {
                  type: "number",
                },
                totalPages: {
                  type: "number",
                },
                totalRecords: {
                  type: "number",
                },
                per_page: {
                  type: "number",
                },
              },
            } as const),
          },
          required: ["success", "data", "meta"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
      404: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  };
}
