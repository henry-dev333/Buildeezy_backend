import type { EntityManager } from "typeorm";
import { AppFastifyInstance, ref } from "../../../openapi";
import { findUser } from "../../../domain/user/findUser";
import { USER_TYPE } from "../../../database/entity/User";
import { findUserCreatedJob } from "../../../domain/job/getJob";
import {
  FirebaseMessaging,
  sendNotification,
} from "../../../domain/Notification/sendNotification";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";
import { STATE } from "../../../database/entity/Job";
import { BID_INVITATION_STATUS } from "../../../database/entity/BidInvitation";
import { findExistingInvitation } from "../../../domain/bidInvitation/findBidInvitation";
import { createBidInvitation } from "../../../domain/bidInvitation/createBidInvitation";
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export { registerBidInvitationController };

function registerBidInvitationController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "POST",
      url: "/jobs/:jobId/invite/:userId",
      schema: createInvitationSchema(),
      handler: async (req, reply) => {
        try {
          const { jobId, userId } = req.params;
          const { ...payload } = req.body.data;
          const currentUserId = req.authorizedUserId;

          // Convert userId from string to number
          const invitedUserId = Number(userId);
          if (isNaN(invitedUserId)) {
            return reply.status(400).send(errorMessage("Invalid user ID"));
          }

          // 1. Validate job exists and is open for bids
          const job = await findUserCreatedJob({ entityManager })({
            jobId,
            userId: currentUserId,
          });

          if (!job) {
            return reply.status(404).send(errorMessage("Job not found"));
          }

          // if (job.state !== STATE.ACTIVE) { //commented manage in fronted
          //   return reply
          //     .status(400)
          //     .send(errorMessage("Job is not open for bids"));
          // }

          // 2. Validate user exists and is eligible to bid
          if (invitedUserId === currentUserId) {
            return reply
              .status(400)
              .send(errorMessage("Cannot invite yourself"));
          }

          const invitedUser = await findUser({ entityManager })(invitedUserId);
          if (!invitedUser) {
            return reply.status(404).send(errorMessage("User not found"));
          }

          // if ( // comment for now if Required add condition
          //   invitedUser.userType !== USER_TYPE.SPECIALIST_V2 &&
          //   invitedUser.userType !== USER_TYPE.CONTRACTER &&
          //   invitedUser.userType !== USER_TYPE.SPECIALIST &&
          //   invitedUser.userType !== USER_TYPE.CONTRACTER_V2
          // ) {
          //   return reply
          //     .status(404)
          //     .send(errorMessage("User is not eligible to bid"));
          // }

          // 3. Check if invitation already exists
          const existingInvitation = await findExistingInvitation({
            entityManager,
          })({
            jobId,
            invitedUserId,
          });

          if (existingInvitation) {
            if (existingInvitation.status === BID_INVITATION_STATUS.ACCEPTED) {
              return reply
                .status(400)
                .send(
                  errorMessage(
                    "User has already accepted an invitation for this job"
                  )
                );
            }
            if (existingInvitation.status === BID_INVITATION_STATUS.PENDING) {
              return reply
                .status(400)
                .send(errorMessage("Invitation already pending"));
            }
            // Allow re-inviting if previous was rejected
          }

          // 4. Create bid invitation record
          const invitation = await createBidInvitation({ entityManager })({
            jobId,
            invitedUserId,
            payload,
          });
          console.log("🚀 ~ handler: ~ invitation:", invitation);
          // 5. Create notification for invited user
          await sendNotification({ entityManager, firebaseMessaging })({
            type: NOTIFICATION_TYPE.BID_INVITATION_SENT,
            actorId: currentUserId,
            recipientId: invitedUserId,
            jobId: jobId,
            bidInvitationId: invitation.id,
          });

          // 6. Return invitation details
          return reply.status(201).send({
            success: true,
            data: {
              invitationId: invitation.id,
              jobId: invitation.jobId,
              invitedUserId: invitation.invitedUserId,
              status: invitation.status,
              title: invitation.title,
              comments: invitation.comments,
              budget: invitation.budget,
              startDate: invitation?.startDate?.toISOString(),
              createdAt: invitation.createdAt.toISOString(),
            },
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
          return reply.status(400).send(errorMessage(`Something went wrong`));
        }
      },
    });
  };
}

function createInvitationSchema() {
  return {
    summary: "Invite user to bid on job",
    description: "Creates a bid invitation for a specific user to bid on a job",
    tags: ["bid-invitations"],
    consumes: ["application/json"],
    produces: ["application/json"],

    params: jsonApi.object({
      properties: {
        jobId: { type: "string", format: "uuid" },
        userId: { type: "integer" }, // Changed to integer
      },
      required: ["jobId", "userId"],
    } as const),

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            title: { type: "string" },
            comments: { type: "string" },
            budget: { type: "string" },
            startDate: { type: "string" },
          },
          required: ["title", "comments", "budget", "startDate"],
        }),
      },
      required: ["data"],
    }),

    response: {
      201: {
        description: "Bid invitation created successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                invitationId: { type: "string", format: "uuid" },
                jobId: { type: "string", format: "uuid" },
                invitedUserId: { type: "number" },
                status: {
                  type: "string",
                  enum: Object.values(BID_INVITATION_STATUS),
                },
                title: { type: "string" },
                comments: { type: "string" },
                budget: { type: "string" },
                startDate: { type: "string", format: "date-time" },
                createdAt: { type: "string", format: "date-time" },
              },
              required: [
                "invitationId",
                "jobId",
                "invitedUserId",
                "status",
                "createdAt",
              ],
            },
          },
          required: ["success", "data"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
      404: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  };
}

function errorMessage(message: string) {
  return {
    errors: [
      {
        title: message,
        detail: message,
        code: "invalid_request",
      },
    ],
  };
}
