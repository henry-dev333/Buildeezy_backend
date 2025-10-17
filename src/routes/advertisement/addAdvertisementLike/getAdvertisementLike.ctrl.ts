import type { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { Advertisement } from "../../../database/entity/Advertisement";
import { getAdvertisementLikes } from "../../../domain/advertisementLike/getLikes";

export { registerGetLikesController };

function registerGetLikesController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/user/advertisement/:adId/likes",
      schema: getLikesSchema(),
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
                    "Invalid pagination parameters. Page must be >= 1 and limit between 1-100",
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
            likes,
            totalCount,
            page: currentPage,
            totalPages,
            limit: currentLimit,
          } = await getAdvertisementLikes({ entityManager })(adId, page, limit);

          return reply.status(200).send({
            success: true,
            data: likes.map((like) => ({
              type: "advertisement_like",
              id: like.id,
              advertisementId: like.advertisementId,
              createdAt: like.createdAt.toISOString(),
              user: {
                id: like.user.id,
                firstName: like.user.firstName,
                lastName: like.user.lastName,
                avatar: like.user.avatar,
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

function getLikesSchema() {
  return {
    summary: "Get advertisement likes",
    description:
      "Retrieves paginated likes for an advertisement with user information",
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
        description: "Likes retrieved successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: jsonApi.type("advertisement_like"),
                  id: { type: "string" },
                  advertisementId: { type: "string" },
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
