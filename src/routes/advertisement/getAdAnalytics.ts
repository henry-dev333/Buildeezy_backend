// controllers/advertisement/getAdAnalytics.ts
import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../openapi'
import { jsonApi } from '../../utility/fastify-json-api-schema'
import { findUserCreatedAd } from '../../domain/advertisement/findAd'
import { AdAnalyticsService } from '../../domain/advertisement/analytics.service'
import { findUser } from '../../domain/user/findUser'

export { registerGetAdAnalyticsController }

function registerGetAdAnalyticsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/user/advertisement/:adId/analytics",
      schema: getAnalyticsSchema(),
      handler: async (req, reply) => {
        const { adId } = req.params;
        const { startDate, endDate } = req.query;
        
        console.log('Analytics request:', { adId, startDate, endDate });
        
        const user = await findUser({ entityManager })(req.authorizedUserId);
        
        // Verify user owns the ad
        const ad = await findUserCreatedAd({ entityManager })({
          userId: user.id,
          adId,
        });

        if (!ad) {
          return reply.status(404).send({
            errors: [
              {
                // detail: "Advertisement not found or unauthorized",
                title: "Advertisement not found",
              },
            ],
          });
        }

        try {
          // Parse dates if provided
          let parsedStartDate = null;
          let parsedEndDate = null;
          
          if (startDate) {
            parsedStartDate = new Date(startDate);
            // Set to start of day
            parsedStartDate.setHours(0, 0, 0, 0);
          }
          
          if (endDate) {
            parsedEndDate = new Date(endDate);
            // Set to end of day
            parsedEndDate.setHours(23, 59, 59, 999);
          }

          console.log('Parsed dates:', { 
            parsedStartDate: parsedStartDate?.toISOString(), 
            parsedEndDate: parsedEndDate?.toISOString() 
          });

          const analytics = await AdAnalyticsService.getAdImpressionAnalytics(
            entityManager,
            adId,
            parsedStartDate,
            parsedEndDate
          );

          // Also get engagement data
          const engagement = await AdAnalyticsService.getAdComprehensiveAnalytics(
            entityManager,
            adId
          );

          return reply.status(200).send({
            data: {
              type: "adAnalytics",
              id: adId,
              attributes: {
                impressions: analytics,
                engagement: engagement.engagement,
              },
            },
          });
        } catch (error) {
          console.error('Analytics error:', error);
          return reply.status(500).send({
            errors: [
              {
                detail: error.message,
                title: "Failed to fetch analytics",
              },
            ],
          });
        }
      },
    });
  };
}

function getAnalyticsSchema() {
  return {
    summary: 'Get advertisement analytics',
    description: 'Get detailed analytics for an advertisement including daily impressions',
    tags: ['advertisement', 'analytics'],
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
        startDate: { type: 'string', format: 'date' },
        endDate: { type: 'string', format: 'date' },
      },
    } as const),

    response: {
      200: {
        description: 'Analytics fetched successfully',
        ...jsonApi.object({
          properties: {
            data: {
              type: 'object',
              properties: {
                type: { type: 'string' },
                id: { type: 'string' },
                attributes: {
                  type: 'object',
                  properties: {
                    impressions: {
                      type: 'object',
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
                    engagement: {
                      type: 'object',
                      properties: {
                        totalLikes: { type: 'number' },
                        totalViews: { type: 'number' },
                        totalComments: { type: 'number' },
                      },
                    },
                  },
                },
              },
            },
          },
          required: ['data'],
        } as const),
      },
      404: jsonApi.errorResponse('Advertisement not found'),
      400: jsonApi.validationErrorResponse(),
      500: jsonApi.errorResponse('Internal server error'),
    } as const,
  }
}