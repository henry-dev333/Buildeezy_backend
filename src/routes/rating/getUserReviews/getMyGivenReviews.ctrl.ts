import { EntityManager } from 'typeorm';

import { AppFastifyInstance } from '../../../openapi';

import { jsonApi } from '../../../utility/fastify-json-api-schema';

import { Rating } from '../../../database/entity/Rating';

import { buildUserReviews } from '../../resources/UserResource';

export { registerGetMyGivenReviewsController };

function registerGetMyGivenReviewsController(app: AppFastifyInstance) {
    return ({ entityManager }: { entityManager: EntityManager }) => {
        app.typedRoute({
            method: 'GET',
            url: '/users/:userId/given-reviews',
            schema: getUserReviewsSchema(),
            handler: async (req, reply) => {
                const { userId } = req.params;
                const { rating, highlight } = req.query;
                
                if (rating && (isNaN(rating) || rating < 1 || rating > 5)) {
                    return reply.status(400).send({
                        errors: [
                            {
                                title: 'Invalid Rating Value',
                                detail: 'Rating must be a numeric value between 1 and 5.',
                            },
                        ],
                    });
                }
                
                if (typeof highlight !== 'undefined' && highlight !== 'true' && highlight !== 'false') {
                    return reply.status(400).send({
                        errors: [
                            {
                                title: 'Invalid Highlight Value',
                                detail: 'Highlight must be true or false.',
                            },
                        ],
                    });
                }

                // Construct the filter conditions
                const whereCondition: Record<string, any> = { clientId: userId };

                if (rating) {
                    whereCondition.experince = Number(rating);
                }

                if (typeof highlight !== 'undefined') {
                    whereCondition.highlight = highlight === 'true';
                }
                
                const reviews = await entityManager.find(Rating, {
                    where: whereCondition,
                    relations: ['client', 'contractor', 'job'],
                });

                if (reviews.length === 0) {
                    return reply.status(404).send({
                        errors: [
                            {
                                title: 'No Reviews Found',
                                detail: `No reviews found for user ID: ${userId}`,
                            },
                        ],
                    });
                }
                
                const formattedReviews = buildUserReviews(reviews);
                
                return reply.status(200).send({
                    data: formattedReviews,
                });
            },
        });
    };
}

function getUserReviewsSchema() {
    return {
        description: 'Fetch all submitted reviews by user ID.',
        summary: 'Get submitted reviews for a specific user ID.',
        tags: ['reviews'],
        params: jsonApi.object({
            properties: {
                userId: { type: 'number', description: 'ID of the user whose reviews you want to fetch' },
            },
            required: ['userId'],
        }),
        querystring: jsonApi.object({
            properties: {
                rating: { type: 'number', minimum: 1, maximum: 5, description: 'Filter reviews by a numeric rating (1-5)' },
                highlight: { type: 'string', enum: ['true', 'false'], description: 'Filter reviews by highlight status (true/false)' },
            },
        }),
        response: {
            200: {
                description: 'Reviews fetched successfully.',
                ...jsonApi.object({
                    properties: {
                        data: {
                            type: 'array',
                            items: {
                                type: 'object'
                            },
                        },
                    },
                    required: ['data'],
                } as const),
            },
            400: jsonApi.object({
              properties: {
                errors: { type: 'object' }
              },
              required: ['errors'],
            } as const),
            404: jsonApi.errorResponse('No reviews found for this user ID.'),
        },
    };
}
