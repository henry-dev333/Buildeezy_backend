import type { EntityManager } from 'typeorm';

import { AppFastifyInstance } from '../../../openapi';
import { jsonApi } from '../../../utility/fastify-json-api-schema';
import { updateProfileDesign } from '../../../domain/user/updateProfileDesign';
import { updateProfileCompletionPercentage } from '../../../domain/user/updateProfileCompletion';

export { registerUpdateProfileDesignController };

function registerUpdateProfileDesignController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'PUT',
      url: '/profile/design',
      schema: updateProfileDesignSchema(),
      handler: async (req, reply) => {
        const { data } = req.body;
        const userId = req.authorizedUserId;

        if (!userId) {
          return reply.status(401).send({
            message: "Unauthorized",
            error: "User ID not found in the request.",
          });
        }

        try {
          const updatedProfileDesign = await updateProfileDesign({
            entityManager,
            profileDesign: data,
            userId
          });

          // Update profile completion percentage after design update
          await updateProfileCompletionPercentage({ entityManager, userId });

          return reply.status(200).send({
            message: 'Profile design updated successfully',
            data: updatedProfileDesign,
          });
        } catch (error) {
          return reply.status(400).send({
            message: 'Failed to update profile design',
            error: error.message,
          });
        }
      },
    });
  };
}

function updateProfileDesignSchema() {
  return {
    summary: 'Update Profile Design',
    description: 'Updates the Profile Design table with the given payload',
    tags: ['profileDesign'],
    consumes: ['application/json'],
    produces: ['application/json'],
    body: jsonApi.object({
      properties: {
        data: {
          type: 'object',
          properties: {
            layout: {
              type: 'object',
              properties: {
                banner: { type: 'string' },
                theme: { type: 'string' },
                font: { type: 'string' },
              },
              additionalProperties: false,
            },
            content: {
              type: 'object',
              properties: {
                slogan: { type: 'string' },
                skills: { type: 'array', items: { type: 'string' } },
                certifications: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      year: { type: 'string' },
                      organization: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          label: { type: 'string' },
                        },
                        additionalProperties: false,
                        required: ['id', 'label'],
                      },
                    },
                    required: ['title', 'year', 'organization'],
                    additionalProperties: false,
                  },
                },
                awards: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      year: { type: 'string' },
                    },
                    required: ['title', 'year'],
                    additionalProperties: false,
                  },
                },
                introVideo: { type: 'string' },
              },
              additionalProperties: false,
            },
            engagement: {
              type: 'object',
              properties: {
                highlightReview: { type: 'string' },
                callToAction: { type: 'string' },
              },
              additionalProperties: false,
            },
            interactive: {
              type: 'object',
              properties: {
                faq: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      question: { type: 'string' },
                      answer: { type: 'string' },
                      displayOrder: { type: 'number' },
                    },
                    required: ['id', 'question', 'answer', 'displayOrder'],
                    additionalProperties: false,
                  },
                },
                approach: { type: 'string' },
              },
              additionalProperties: false,
            },
          },
          additionalProperties: false,
        },
      },
      required: ['data'],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: 'string' },
          data: { type: 'object' },
        },
        required: ['message', 'data'],
      } as const),
      400: jsonApi.object({
        properties: {
          message: { type: 'string' },
          error: { type: 'string' },
        },
        required: ['message', 'error'],
      } as const),
      401: jsonApi.object({
        properties: {
          message: { type: 'string' },
          error: { type: 'string' },
        },
        required: ['message', 'error'],
      } as const),
    },
  };
}

