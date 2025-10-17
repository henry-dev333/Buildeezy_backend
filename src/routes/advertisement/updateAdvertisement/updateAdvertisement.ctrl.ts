import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUserCreatedAd } from '../../../domain/advertisement/findAd'
import { updateAd } from '../../../domain/advertisement/updateAd'
import { buildAdResource } from '../../resources/advertisement'
import { findUser } from '../../../domain/user/findUser'

export { registerUpdateAdController }

function registerUpdateAdController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "PUT",
      url: "/user/advertisement/:adId",
      schema: updateAdSchema(),
      handler: async (req, reply) => {
        const { adId } = req.params;
        const { type: _type, ...payload } = req.body.data;
        const ad = await findUserCreatedAd({ entityManager })({
          userId: req.authorizedUserId,
          adId,
        });
        if (!ad) {
          return reply.status(404).send({
            errors: [
              {
                detail: "Advertisement not found",
                title: "Advertisement not found",
              },
            ],
          });
        }
        const updatedAd = await updateAd({ entityManager })({
          userId: req.authorizedUserId,
          adId,
          payload,
        });
        return reply.status(200).send({
          data: {
            ...buildAdResource(updatedAd, true),
          },
        });
      },
    });
  };
}

function updateAdSchema() {
  return {
    summary: 'Update ad with the provided details',
    description: 'Update ad with the provided details',
    tags: ['advertisement'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        adId: { type: 'string' },
      },
      required: ['adId'],
    } as const),

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type('update_advertisement'),
            adType: { type: 'string', nullable: true },
            businessName: { type: 'string', nullable: true },
            headline: { type: 'string', nullable: true },
            description: { type: 'string', nullable: true },
            duration: { type: 'string', nullable: true },
            expireAt: { type: 'string' },
            startAt: { type: 'string' },
            audience: {
              type: 'array',
              items: {
                type: 'string',
                enum: ['contractor', 'specialist', 'vendor', 'client'],
              },
            },
            professionalType: {
              type: 'array',
              items: {
                type: 'string',
              },
            },
            documents: {
              type: 'array',
              items: {
                type: 'string',
              },
            },
            url: { type: 'string' },
            logo: { type: 'string' },
            banner: { type: 'string', nullable: true },
            theme: { type: 'string', nullable: true },
            font: { type: 'string', nullable: true },
            approach: { type: 'string', nullable: true },
            highlightReview: { type: 'string', nullable: true },
            callToAction: { type: 'string', nullable: true },
            displayOnDashboard: { type: 'boolean', nullable: true },
            faq: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number' },
                  userId: { type: 'number' },
                  question: { type: 'string' },
                  answer: { type: 'string' },
                  displayOrder: { type: 'number' },
                },
                required: ['question', 'answer', 'displayOrder'],
              },
              nullable: true,
            },
          },
          required: ['type'],
        }),
      },
      required: ['data'],
    }),

    response: {
      200: {
        description: 'Advertisement Updated successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref('Ad')],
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
