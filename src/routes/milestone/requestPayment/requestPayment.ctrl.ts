import type { EntityManager } from "typeorm";
import { AppFastifyInstance, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { findUser } from "../../../domain/user/findUser";
import { buildMilestoneResource } from "../../resources/milestone";
import {
  FirebaseMessaging,
  sendNotification,
} from "../../../domain/Notification/sendNotification";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";
import { findMilestoneWithState } from "../../../domain/milestone/findMilestone";
import { MILESTONE_STATE } from "../../../database/entity/Milestone";
import { requestPaymentForMilestone } from "../../../domain/milestone/payMilestone";
import { sendWhatsAppAlert } from "../../../services/messageBird";

export { registerRequestMilestoneController };

function registerRequestMilestoneController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "PUT",
      url: "/milestone/:milestoneId/request-payment",
      schema: createJobSchema(),
      handler: async (req, reply) => {
        const { milestoneId } = req.params;

        const user = await findUser({ entityManager })(req.authorizedUserId);

        const milestone = await findMilestoneWithState({ entityManager })({
          milestoneId,
          state: [MILESTONE_STATE.ACTIVE, MILESTONE_STATE.PARTIAL],
        });

        if (!milestone || milestone.contractorId !== user.id) {
          return reply.status(404).send({
            errors: [
              {
                detail: "Milestone not found",
                title: "Milestone not found",
              },
            ],
          });
        }

        const updatedMilestone = await requestPaymentForMilestone({
          entityManager,
        })({
          milestoneId: milestone.id,
        });

        
        await sendWhatsAppAlert({
          phoneNumber: milestone.job.author.phoneNumber, // CLIENT's phone (who needs to pay)
          template: "MILESTONE_PAYMENT_REQUESTED",
          receiverName: `${milestone.job.author.firstName} ${
            milestone.job.author.lastName || ""
          }`.trim(), // CLIENT's name
          contentArgs: [milestone.amount.toString()],
          appLink: `${process.env.FRONTEND_URL.replace(
            /^https:\/\//,
            ""
          )}/my-contracts/view/${milestone.jobId}`,
        });

        await sendNotification({ entityManager, firebaseMessaging })({
          type: NOTIFICATION_TYPE.PAYMENT_REQUESTED,
          actorId: req.authorizedUserId, // contractor requesting payment
          recipientId: milestone.job.authorId, // client who should receive notification ✅ This is correct
          jobId: milestone.jobId,
          milestoneId: milestone.id,
        });

        return reply.status(200).send({
          data: {
            ...buildMilestoneResource(updatedMilestone),
          },
        });
      },
    });
  };
}

function createJobSchema() {
  return {
    summary: "Request Milestone",
    description: "Request Milestone ",
    tags: ["milestone"],
    consumes: ["application/json"],
    produces: ["application/json"],

    params: jsonApi.object({
      properties: {
        milestoneId: { type: "string" },
      },
      required: ["milestoneId"],
    } as const),

    response: {
      200: {
        description: "Payment requested successfully",
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref("Milestone")],
            },
          },
          required: ["data"],
        } as const),
      },
      404: jsonApi.errorResponse("Milestone not found"),
      400: jsonApi.errorResponceWithDynamiceMessage(),
      401: jsonApi.errorResponse(
        "You are not authorise to perform this action"
      ),
    } as const,
  };
}
function errorMessage(message: string) {
  return {
    errors: [
      {
        title: message,
        detail: message,
      },
    ],
  };
}
