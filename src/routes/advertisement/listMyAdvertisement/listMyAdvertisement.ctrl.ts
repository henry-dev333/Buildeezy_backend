import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUser } from '../../../domain/user/findUser'
import { parseFilterQuery } from '../../../utility/commonFunction'
import { AD_STATE, Advertisement } from '../../../database/entity/Advertisement'
import { buildAdResource } from '../../resources/advertisement'
import { selectMyAds } from '../../../domain/advertisement/findAd'

export { registerMyAdsController }

function registerMyAdsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/user/my-advertisements",
      schema: getMyAds(),
      handler: async (req, reply) => {
        const { page, pageSize, state, adType } = req.query;
        const adState = state
          ? parseFilterQuery(state)
          : [...Object.values(AD_STATE)];
        const user = await findUser({ entityManager })(req.authorizedUserId);
        
        const advertisements = selectMyAds({
          entityManager,
        })({
          authorId: user.id,
          page,
          pageSize,
          state: adState,
          adType
        });

        const { entities, raw } = await advertisements.getRawAndEntities();

        // Add count properties to existing entities instead of creating new objects
        const ads = entities.map((ad, index) => {
          // Add count properties directly to the entity instance
          (ad as any).likeCount = Number(raw[index].likeCount || 0);
          (ad as any).viewCount = Number(raw[index].viewCount || 0);
          (ad as any).commentCount = Number(raw[index].commentCount || 0);
          (ad as any).impressionCount = Number(raw[index].impressionCount || 0);
          
          return ad;
        });

        const total = await advertisements.getCount();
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
    description: 'Get my ads',
    summary: 'Get my ads',
    tags: ['advertisement'],
    consumes: ['application/json'],
    produces: ['application/json'],

    querystring: jsonApi.object({
      properties: {
        page: {
          type: 'number',
          default: 1,
        },
        pageSize: {
          type: 'number',
          default: 5,
          maximum: 100,
          minimum: 5,
        },
        state: jsonApi.includeQuery([...Object.values(AD_STATE)]),
        adType: {
          type: 'string',
          description: 'Filter by advertisement type',
          nullable: true
        }
      },
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              oneOf: [{ 
                allOf: [
                  ref('Ad'),
                  {
                    type: 'object',
                    properties: {
                      likeCount: { type: 'number' },
                      viewCount: { type: 'number' },
                      commentCount: { type: 'number' },
                      impressionCount: { type: 'number' },
                    }
                  }
                ] 
              }],
            },
          },
          meta: jsonApi.object({
            properties: {
              page: {
                type: 'number',
              },
              totalPages: {
                type: 'number',
              },
              totalRecords: {
                type: 'number',
              },
            },
          } as const),
        },
        required: ['data', 'meta'],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
    } as const,
  }
}