// Updated controllers/advertisement/getAd.ts
import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findCreatedAd } from '../../../domain/advertisement/findAd'
import { buildAdResource } from '../../resources/advertisement'
import { findUser } from '../../../domain/user/findUser'
import { AdAnalyticsService } from '../../../domain/advertisement/analytics.service'

export { registerGetAdController }

function registerGetAdController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/user/advertisement/:adId",
      schema: updateGetSchema(),
      handler: async (req, reply) => {
        const { adId } = req.params;
        const { includeAnalytics } = req.query;
        
        const user = await findUser({ entityManager })(req.authorizedUserId);
        const ad = await findCreatedAd({ entityManager })({
          adId,
        });
        
        if (
          !ad ||
          (ad.authorId !== user.id && !ad.audience.includes(user.userType))
        ) {
          return reply.status(404).send({
            errors: [
              {
                detail: "Advertisement not found",
                title: "Advertisement not found",
              },
            ],
          });
        }

        let analyticsData = null;
        
        // Include analytics if requested and user owns the ad
        if (includeAnalytics === 'true' && ad.authorId === user.id) {
          try {
            analyticsData = await AdAnalyticsService.getAdImpressionAnalytics(
              entityManager,
              adId
            );
          } catch (error) {
            console.error('Failed to fetch analytics:', error);
            // Don't fail the whole request if analytics fail
          }
        }

        const adResource = buildAdResource(ad, false);
        
        return reply.status(200).send({
          data: {
            ...adResource,
            analytics: analyticsData,
          },
        });
      },
    });
  };
}

function updateGetSchema() {
  return {
    summary: 'Get single advertisement',
    description: 'Get single advertisement with optional analytics',
    tags: ['advertisement'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        adId: { type: 'string' },
      },
      required: ['adId'],
    } as const),

    querystring: jsonApi.object({
      properties: {
        includeAnalytics: { type: 'string', enum: ['true', 'false'] },
      },
    } as const),

    response: {
      200: {
        description: 'Advertisement fetched successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [
                ref('Ad'),
                {
                  type: 'object',
                  properties: {
                    analytics: {
                      type: 'object',
                      nullable: true,
                      properties: {
                        dailyImpressions: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              date: { type: 'string' },
                              count: { type: 'number' },
                              cumulativeCount: { type: 'number' },
                            },
                          },
                        },
                        totalImpressions: { type: 'number' },
                        uniqueUsers: { type: 'number' },
                      },
                    },
                  },
                },
              ],
            },
          },
          required: ['data'],
        } as const),
      },
      404: jsonApi.errorResponse('Advertisement not found'),
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}