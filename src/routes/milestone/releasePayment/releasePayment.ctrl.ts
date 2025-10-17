import Stripe from "stripe";
import type { EntityManager } from "typeorm";
import { MILESTONE_STATE } from "../../../database/entity/Milestone";
import { MilestonePaymentType, MilestoneTransaction, MilestoneTransactionStatus } from "../../../database/entity/MilestoneTransaction";
import { findMilestoneWithState } from "../../../domain/milestone/findMilestone";
import { config } from "../../../domain/token/key";
import { findUser } from "../../../domain/user/findUser";
import { AppFastifyInstance } from "../../../openapi";
import { sendWhatsAppAlert } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export { registerReleasePaymentController };

function registerReleasePaymentController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/milestone/:milestoneId/release-payment",
      schema: releasePaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { milestoneId } = req.params;
          const milestone = await findMilestoneWithState({ entityManager })({
            milestoneId,
            state: [
              MILESTONE_STATE.ACTIVE,
              MILESTONE_STATE.PAYMENT_REQUESTED,
              MILESTONE_STATE.PARTIAL,
              MILESTONE_STATE.DISPUTED,
            ],
          });
          if (!milestone) {
            return reply.status(404).send({
              errors: [
                { title: "Milestone not found", detail: "Milestone not found" },
              ],
            });
          }
          // Only the job author can release payment
        //   if (milestone.job.authorId !== req.authorizedUserId) {
        //     return reply.status(401).send({
        //       errors: [
        //         {
        //           title: "You are not authorise to perform this action",
        //           detail: "You are not authorise to perform this action",
        //         },
        //       ],
        //     });
        //   }
          // Fetch Stripe IDs for client and contractor
          const client = await findUser({ entityManager })(milestone.job.authorId);
          const contractor = await findUser({ entityManager })(milestone.contractorId);
          if (!client?.stripeAccountId) {
            return reply.status(400).send(errorMessage("Client Stripe account not found"));
          }
          if (!contractor?.stripeAccountId) {
            return reply.status(400).send(errorMessage("Contractor Stripe account not found"));
          }
          if (!process.env.STRIPE_SECRET_KEY) {
            return reply.status(400).send(errorMessage("Stripe secret key not configured"));
          }
          const stripe = new Stripe(config.stripeSecretKey, {
            apiVersion: "2025-04-30.basil",
          });
          const amount = Number(milestone.amount);
          if (isNaN(amount) || amount <= 0) {
            return reply.status(400).send(errorMessage("Invalid payment amount"));
          }
          const amountInCents = Math.round(amount * 100);
          // Transfer funds from platform to contractor
          let transfer;
          try {
            transfer = await stripe.transfers.create({
              amount: amountInCents,
              currency: "usd",
              destination: contractor.stripeAccountId,
              metadata: {
                milestoneId: milestone.id,
                jobId: milestone.jobId,
              },
            });
          } catch (stripeError: any) {
            return reply.status(400).send(errorMessage(stripeError.message || "Stripe transfer failed"));
          }
          // Record transaction for client (payer)
          await entityManager.getRepository(MilestoneTransaction).save({
            milestone: milestone,
            amount: amount,
            stripePaymentId: transfer.id,
            user: client,
            recipient: contractor,
            status: MilestoneTransactionStatus.PAID,
            paymentType: MilestonePaymentType.FULL,
          });

          // send whatsapp notification to contractor
          await sendWhatsAppAlert(
            {
              phoneNumber: milestone.contractor.phoneNumber,
              template: "RELEASE_PAYMENT",
              receiverName: `${milestone.contractor.firstName} ${milestone.contractor.lastName || ""}`.trim(), // receiver_name
              contentArgs: [amount.toString()], // amount
              appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/my-contracts/view/${milestone.jobId}` // app_link
            }
          );

          return reply.status(200).send({
            data: {
              message: "Payment released successfully",
              transferId: transfer.id,
            },
          });
        } catch (error: any) {
          return reply.status(400).send({
            errors: [
              {
                detail: error.message || "Something went wrong",
                title: error.message || "Something went wrong",
              },
            ],
          });
        }
      },
    });
  };
}

function releasePaymentSchema() {
  return {
    summary: "Release Payment for Milestone",
    description: "Release payment for a milestone by milestoneId.",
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
        description: "Payment released successfully",
        ...jsonApi.object({
          properties: {
            data: {
              type: "object",
              properties: {
                message: { type: "string" },
                transferId: { type: "string" },
              },
              required: ["message", "transferId"],
            },
          },
          required: ["data"],
        } as const),
      },
      404: jsonApi.errorResponse("Milestone not found"),
      400: jsonApi.errorResponceWithDynamiceMessage(),
      401: jsonApi.errorResponse("You are not authorise to perform this action"),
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
