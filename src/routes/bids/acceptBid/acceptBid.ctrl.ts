import type { EntityManager } from "typeorm";
import { BID_STATE } from "../../../database/entity/Bids";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";
import { PastClients } from "../../../database/entity/PastClients";
import {
  findAcceptedBidOnJob,
  findOneOrFailBid,
  findPostedBidWithoutAuthor,
} from "../../../domain/bid/findBid";
import { acceptBid } from "../../../domain/bid/updateBid";
import { findUserCreatedJob } from "../../../domain/job/getJob";
import { addJobContractor } from "../../../domain/jobContractors/createJobContractors";
import {
  FirebaseMessaging,
  sendNotification,
} from "../../../domain/Notification/sendNotification";
import { findUser } from "../../../domain/user/findUser";
import { AppFastifyInstance, ref } from "../../../openapi";
import { sendWhatsAppAlert } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { buildBidResource } from "../../resources/bid";

export { registerAcceptBidController };

function registerAcceptBidController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "PUT",
      url: "/bid/:jobId/:bidId/accept",
      schema: createJobSchema(),
      handler: async (req, reply) => {
        const { jobId, bidId } = req.params;
        const user = await findUser({ entityManager })(req.authorizedUserId);
        const job = await findUserCreatedJob({ entityManager })({ 
          jobId,
          userId: user.id,
        });
        if (!job) {
          return reply.status(400).send(errorMessage(`Job not found`));
        }
        const bid = await findAcceptedBidOnJob({ entityManager })({
          bidId,
        });
        if (bid) {
          return reply
            .status(400)
            .send(errorMessage(`You have already accepted a bid for this job`));
        }
        const currentBid = await findPostedBidWithoutAuthor({ entityManager })({
          bidId,
          jobId,
        });
        if (currentBid.state === BID_STATE.REJECTED) {
          return reply
            .status(400)
            .send(errorMessage(`You cannot accept a rejected bid`));
        }
        await acceptBid({ entityManager })({
          bid: currentBid,
          jobId,
        });

        // Create and save JobContractor record
        await addJobContractor({ entityManager })({
          job: job,
          contractor: currentBid.authorId,
        });

        // Add PastClient when client accept Bid.
        await entityManager.save(PastClients, {
          jobId,
          userId: currentBid.authorId,
        });

        const bidDetails = await findOneOrFailBid({ entityManager })({
          bidId,
        });
        await sendNotification({ entityManager, firebaseMessaging })({
          type: NOTIFICATION_TYPE.BID_ACCEPTED,
          actorId: user.id,
          recipientId: currentBid.authorId,
          jobId: currentBid.jobId,
          bidId: currentBid.id,
        });

        //send whatsapp notification to professional
        const bidder = await findUser({ entityManager })(currentBid.authorId)

        await sendWhatsAppAlert(
          {
            phoneNumber: bidder.phoneNumber,
            template: "APPROVE_BID",
            receiverName: `${bidder.firstName} ${bidder.lastName || ""}`.trim(), // receiver_name
            appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/my-contracts/view/${jobId}` // app_link
          }
        );
        return reply.status(200).send({
          data: {
            ...buildBidResource(bidDetails, true),
          },
        });
      },
    });
  };
}

function createJobSchema() {
  return {
    summary: "Accept bid",
    description: "Accept bid",
    tags: ["bids"],
    consumes: ["application/json"],
    produces: ["application/json"],

    params: jsonApi.object({
      properties: {
        jobId: { type: "string" },
        bidId: { type: "string" },
      },
      required: ["jobId", "bidId"],
    } as const),

    response: {
      200: {
        description: "Bid rejected successfully",
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref("Bid")],
            },
          },
          required: ["data"],
        } as const),
      },
      404: jsonApi.errorResponceWithDynamiceMessage(),
      400: jsonApi.errorResponceWithDynamiceMessage(),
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
