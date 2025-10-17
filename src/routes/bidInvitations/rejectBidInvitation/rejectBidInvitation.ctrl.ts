import type { EntityManager } from "typeorm";
import { FastifyInstance } from "fastify";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import {
  FirebaseMessaging,
  sendNotification,
} from "../../../domain/Notification/sendNotification";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";
import { BID_INVITATION_STATUS } from "../../../database/entity/BidInvitation";
import { findOneOrFailInvitation } from "../../../domain/bidInvitation/findBidInvitation";
import { rejectInvitation } from "../../../domain/bidInvitation/updateBidInvitation";

export { registerBidInvitationRejectionController };

function registerBidInvitationRejectionController(app: FastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "POST",
      url: "/jobs/:jobId/invitations/:invitationId/reject",
      schema: createRejectInvitationSchema(),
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
              .send(errorMessage("You can only reject your own invitations"));
          }

          if (invitation.status !== BID_INVITATION_STATUS.PENDING) {
            return reply
              .status(400)
              .send(
                errorMessage(
                  invitation.status === BID_INVITATION_STATUS.REJECTED
                    ? "Invitation already rejected"
                    : "Invitation was already accepted"
                )
              );
          }

          // 2. Update invitation status to 'rejected'
          const updatedInvitation = await rejectInvitation({ entityManager })({
            invitationId,
          });

          // 3. Create notification for job owner
          await sendNotification({ entityManager, firebaseMessaging })({
            type: NOTIFICATION_TYPE.BID_INVITATION_REJECTED,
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
              status: BID_INVITATION_STATUS.REJECTED,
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

function createRejectInvitationSchema() {
  return {
    summary: "Reject bid invitation",
    description: "Reject a pending bid invitation",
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
        description: "Invitation rejected successfully",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                invitationId: { type: "string", format: "uuid" },
                status: {
                  type: "string",
                  const: BID_INVITATION_STATUS.REJECTED,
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
