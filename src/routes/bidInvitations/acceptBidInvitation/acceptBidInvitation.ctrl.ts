import type { EntityManager } from "typeorm";
import { FastifyInstance } from "fastify";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import {
  FirebaseMessaging,
  sendNotification,
} from "../../../domain/Notification/sendNotification";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";
import { BID_INVITATION_STATUS } from "../../../database/entity/BidInvitation";
import { acceptInvitation } from "../../../domain/bidInvitation/updateBidInvitation";
import { findOneOrFailInvitation } from "../../../domain/bidInvitation/findBidInvitation";

export { registerBidInvitationAcceptController };

function registerBidInvitationAcceptController(app: FastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "POST",
      url: "/jobs/:jobId/invitations/:invitationId/accept",
      schema: createAcceptInvitationSchema(),
      handler: async (req, reply) => {
        try {
          const { jobId, invitationId } = req.params;
          const userId = req.authorizedUserId;

          // 1. Validate invitation exists and is pending
          const invitation = await findOneOrFailInvitation({ entityManager })({
            invitationId,
          });

          if (invitation.invitedUserId !== userId) {
            return reply
              .status(403)
              .send(errorMessage("You can only accept your own invitations"));
          }

          if (invitation.status !== BID_INVITATION_STATUS.PENDING) {
            return reply
              .status(400)
              .send(
                errorMessage(
                  invitation.status === BID_INVITATION_STATUS.ACCEPTED
                    ? "Invitation already accepted"
                    : "Invitation was rejected"
                )
              );
          }

          // 2. Update invitation status to 'accepted'
          const updatedInvitation = await acceptInvitation({ entityManager })({
            invitationId,
          });

          // 3. Create notification for job owner
          await sendNotification({ entityManager, firebaseMessaging })({
            type: NOTIFICATION_TYPE.BID_INVITATION_ACCEPTED,
            actorId: userId,
            recipientId: invitation.job.authorId,
            jobId: jobId,
            bidInvitationId: invitationId,
          });

          // 4. Return updated invitation details
          return reply.status(200).send({
            success: true,
            data: {
              invitationId: updatedInvitation.id,
              status: updatedInvitation.status,
              updatedAt: updatedInvitation.updatedAt.toISOString(),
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

function createAcceptInvitationSchema() {
  return {
    summary: "Accept bid invitation",
    description: "Accept a pending bid invitation",
    tags: ["bid-invitations"],
    consumes: ["application/json"],
    produces: ["application/json"],

    params: jsonApi.object({
      properties: {
        jobId: { type: "string", format: "uuid" },
        invitationId: { type: "string", format: "uuid" },
      },
      required: ["jobId", "invitationId"],
    } as const),

    response: {
      200: {
        description: "Invitation accepted successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                invitationId: { type: "string", format: "uuid" },
                status: {
                  type: "string",
                  const: BID_INVITATION_STATUS.ACCEPTED,
                },
                updatedAt: { type: "string", format: "date-time" },
              },
              required: ["invitationId", "status", "updatedAt"],
            },
          },
          required: ["success", "data"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
      403: jsonApi.errorResponceWithDynamiceMessage(),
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
