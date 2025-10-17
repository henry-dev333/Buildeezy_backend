import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { findUserJobCreatedWithState } from '../../../domain/job/getJob'
import { STATE } from '../../../database/entity/Job'
import { findUser } from '../../../domain/user/findUser'
import { findRatingForJob } from '../../../domain/rating/findRating'
import { giveRating } from '../../../domain/rating/giveRating'
import { FirebaseMessaging, sendNotification } from '../../../domain/Notification/sendNotification'
import { NOTIFICATION_TYPE } from '../../../database/entity/Notifications'

export { registerGiveRatingToJobController }

function registerGiveRatingToJobController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "POST",
      url: "/jobs/:jobId/:contractorId/rate",
      schema: giveRatingSchema(),
      handler: async (req, reply) => {
        const { jobId, contractorId } = req.params;
        const user = await findUser({ entityManager })(req.authorizedUserId);
        const job = await findUserJobCreatedWithState({ entityManager })({
          jobId,
          userId: user.id,
          state: [STATE.COMPLETED],
        });
        if (!job) {
          return reply.status(404).send({
            errors: [
              {
                detail: "Job not found",
                title: "Job not found",
              },
            ],
          });
        }
        const rating = await findRatingForJob({ entityManager })({
          userId: user.id,
          jobId,
          contractorId
        });
        if (rating) {
          return reply.status(400).send({
            errors: [
              {
                detail: "You have already posted a rating",
                title: "You have already posted a rating",
              },
            ],
          });
        }

        const saveRating = await giveRating({ entityManager })({
          userId: user.id,
          jobId,
          contractorId: contractorId,
          payload: req.body.data,
        });

        await sendNotification({ entityManager, firebaseMessaging })({
          type: NOTIFICATION_TYPE.REVIEW_RECEIVED,
          actorId: user.id,
          recipientId: contractorId,
          jobId: jobId,
          ratingId: saveRating.id,
        });

        return reply.status(204).send();
      },
    });
  };
}

function giveRatingSchema() {
  return {
    description: "rate a job",
    summary: "rate a job",
    tags: ["rating"],
    consumes: ["application/json"],
    produces: ["application/json"],

    params: jsonApi.object({
      properties: {
        jobId: { type: "string" },
        contractorId: { type: "number" },
      },
      required: ["jobId"],
    } as const),

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type("post_rating"),
            quality: {
              type: "number",
              enum: [1, 2, 3, 4, 5],
            },
            qualityReason: {
              type: "string",
            },
            timelineMeeetings: {
              type: "number",
              enum: [1, 2, 3, 4, 5],
            },
            timelineMeeetingsReason: {
              type: "string",
            },
            costing: {
              type: "number",
              enum: [1, 2, 3, 4, 5],
            },
            costingReason: {
              type: "string",
            },
            experince: {
              type: "number",
              enum: [1, 2, 3, 4, 5],
            },
            experinceReason: {
              type: "string",
            },
            likes: {
              type: "string",
            },
            dislikes: {
              type: "string",
            },
          },
          required: [
            "type",
            "quality",
            "costing",
            "experince",
            "likes",
            "dislikes",
            "timelineMeeetings",
          ],
        }),
      },
      required: ["data"],
    }),
    response: {
      204: jsonApi.emptyResponse("Rating submitted successfully"),
      404: jsonApi.errorResponse("Job not found"),
      401: authorizedRoute.unauthorizedResponse(),
      400: jsonApi.errorResponse("You have already posted a rating"),
    } as const,
  };
}
