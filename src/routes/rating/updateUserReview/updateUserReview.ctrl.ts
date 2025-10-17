import { EntityManager } from 'typeorm';
import { AppFastifyInstance } from '../../../openapi';
import { jsonApi } from '../../../utility/fastify-json-api-schema';
import { Rating } from '../../../database/entity/Rating';
import { buildUserReview } from '../../resources/UserResource';

export { registerUpdateUserReviewController };

function registerUpdateUserReviewController(app: AppFastifyInstance) {
    return ({ entityManager }: { entityManager: EntityManager }) => {
        app.typedRoute({
            method: 'PATCH',
            url: '/users/reviews/:reviewId',
            schema: updateUserReviewSchema(),
            handler: async (req, reply) => {
                const { reviewId } = req.params;
                const { data } = req.body;

                // Check if the review exists
                const existingReview = await entityManager.findOne(Rating, { where: { id: reviewId } });

                if (!existingReview) {
                    return reply.status(404).send({
                        errors: [
                            {
                                title: 'Review Not Found',
                                detail: `No review found with ID: ${reviewId}`,
                            },
                        ],
                    });
                }

                // Update only the fields present in the payload
                for (const [key, value] of Object.entries(data)) {
                    if (Object.prototype.hasOwnProperty.call(existingReview, key)) {
                        existingReview[key] = value;
                    }
                }             

                // Save the updated review
                try {
                    const updatedReview = await entityManager.save(Rating, existingReview);
                    const formattedReview = buildUserReview(updatedReview);
                    return reply.status(200).send({
                        data: formattedReview,
                    });
                } catch (err) {
                    return reply.status(500).send({
                        errors: [
                            {
                                title: 'Internal Server Error',
                                detail: 'An error occurred while updating the review.',
                            },
                        ],
                    });
                }
            },
        });
    };
}

function updateUserReviewSchema() {
    return {
        description: 'Update a specific review by ID.',
        summary: 'Update user review.',
        tags: ['reviews'],
        params: jsonApi.object({
            properties: {
                reviewId: { type: 'number', description: 'ID of the review to update' },
            },
            required: ['reviewId'],
        }),
        body: jsonApi.object({
            properties: {
                data: {
                    type: 'object',
                },
            },
            required: ['data'],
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
            404: jsonApi.errorResponse('Review not found.'),
            400: jsonApi.errorResponse('Invalid request payload.'),
            500: jsonApi.errorResponse('An error occurred while updating the review.'),
        },
    };
}
