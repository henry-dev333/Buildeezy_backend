import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { findUser } from "../../../domain/user/findUser";
import { buildAdResource } from "../../resources/advertisement";
import { selectAds } from "../../../domain/advertisement/findAd";

export { registerAdsController };

function registerAdsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/user/advertisements",
      schema: getMyAds(),
      handler: async (req, reply) => {
        const { page, pageSize, adType } = req.query;
        const user = await findUser({ entityManager })(req.authorizedUserId);
        const advertisements = selectAds({
          entityManager,
        })({
          userId: user.id,
          page,
          pageSize,
          userType: user.userType,
          adType,
        });

        const { entities, raw } = await advertisements.getRawAndEntities();

        const ads = entities.map((ad, index) => {
          (ad as any).likeCount = Number(raw[index].likeCount || 0);
          (ad as any).viewCount = Number(raw[index].viewCount || 0);
          (ad as any).commentCount = Number(raw[index].commentCount || 0);
          (ad as any).isLiked = Number(raw[index].isLiked) === 1;
          (ad as any).impressionCount = Number(raw[index].impressionCount || 0);
          (ad as any).webinarId = raw[index].ad_webinar_id || "";

          return ad; // Return the original entity with added properties
        });

        const total = await advertisements.getCount(); // run separately to avoid duplicate joins in .getRawAndEntities()

        const totalPages = Math.ceil(total / pageSize);

        return reply.status(200).send({
          data: ads.map((ad) => ({
            ...buildAdResource(ad, false),
          })),
          meta: { page, totalPages, totalRecords: total },
        });
      },
    });
  };
}

function getMyAds() {
  return {
    description: "Get ads",
    summary: "Get ads",
    tags: ["advertisement"],
    consumes: ["application/json"],
    produces: ["application/json"],

    querystring: jsonApi.object({
      properties: {
        page: {
          type: "number",
          default: 1,
        },
        pageSize: {
          type: "number",
          default: 5,
          maximum: 100,
          minimum: 5,
        },
        adType: {
          type: "string",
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
              oneOf: [{ allOf: [ref("Ad")] }],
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
            },
          } as const),
        },
        required: ["data", "meta"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
    } as const,
  };
}
