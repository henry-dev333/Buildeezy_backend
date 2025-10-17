import Stripe from "stripe";
import type { EntityManager } from "typeorm";
import { MILESTONE_STATE } from "../../../database/entity/Milestone";
import { MilestonePaymentType, MilestoneTransaction, MilestoneTransactionStatus } from "../../../database/entity/MilestoneTransaction";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";
import { PAYMENT_AND_DISPUTE_STATE } from "../../../database/entity/PaymentAndDispute";
import { findMilestoneWithState } from "../../../domain/milestone/findMilestone";
import { payMilestone } from "../../../domain/milestone/payMilestone";
import {
  FirebaseMessaging,
  sendNotification,
} from "../../../domain/Notification/sendNotification";
import { config } from "../../../domain/token/key";
import { findUser } from "../../../domain/user/findUser";
import { AppFastifyInstance, ref } from "../../../openapi";
import { sendWhatsAppAlert } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { buildMilestoneResource } from "../../resources/milestone";
import { StartButtonPayoutService } from "../../../domain/startbutton/Transfer/StartButtonPayoutService";

export { registerPayMilestoneController };

function registerPayMilestoneController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "POST",
      url: "/milestone/:milestoneId/pay",
      schema: createJobSchema(),
      handler: async (req, reply) => {
        try {
          const {
            type: _type,
            isPartialPaymentReleased,
            ...payload
          } = req.body.data;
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
                {
                  detail: "Milestone not found",
                  title: "Milestone not found",
                },
              ],
            });
          }

          if (milestone.job.authorId !== req.authorizedUserId) {
            return reply.status(401).send({
              errors: [
                {
                  title: "You are not authorise to perform this action",
                  detail: "You are not authorise to perform this action",
                },
              ],
            });
          }

          // 1. Fetch Stripe IDs for client and contractor

          const client = await findUser({ entityManager })(
            milestone.job.authorId
          );
          const contractor = await findUser({ entityManager })(
            milestone.contractorId
          );
          
          // Check if milestone was paid through startButton - if so, skip Stripe account validation
          const isStartButtonPayment = milestone.paymentMethodProvider === "startbutton";
          
          if (!isStartButtonPayment) {
            if (!client?.stripeAccountId) {
              return reply
                .status(400)
                .send(errorMessage("Client Stripe account not found"));
            }
            if (!contractor?.stripeAccountId) {
              return reply
                .status(400)
                .send(errorMessage("Contractor Stripe account not found"));
            }
          }

          const amount = Number(milestone.amount);
          if (isNaN(amount) || amount <= 0) {
            return reply.status(400).send(errorMessage("Invalid payment amount"));
          }

          let transfer: Stripe.Transfer | undefined;
          let transactionData: any;

          if (isStartButtonPayment) {
            // For startButton payments, initiate payout to contractor using their configured payout settings
            if (!contractor?.startButtonPayoutEnabled || !contractor?.startButtonPayoutSettings) {
              return reply
                .status(400)
                .send(errorMessage("Contractor has not set up StartButton payout settings"));
            }

            const payoutSettings = contractor.startButtonPayoutSettings;
            let transferResult: any;

            try {
              if (payoutSettings.preferredMethod === 'bank' && payoutSettings.bankDetails) {
                // Bank transfer
                transferResult = await StartButtonPayoutService.transferToBank({
                  amount: amount,
                  currency: payoutSettings.currency,
                  country: payoutSettings.country,
                  bankCode: payoutSettings.bankDetails.bankCode,
                  accountNumber: payoutSettings.bankDetails.accountNumber,
                  accountName: payoutSettings.bankDetails.accountName,
                  reference: `milestone_${milestone.id}_${Date.now()}`,
                  webhookUrl: `${process.env.BACKEND_URL}/startbutton/webhook`
                });
              } else if (payoutSettings.preferredMethod === 'mobile_money' && payoutSettings.mobileMoneyDetails) {
                // Mobile money transfer
                transferResult = await StartButtonPayoutService.transferToMobileMoney({
                  amount: amount,
                  currency: payoutSettings.currency,
                  country: payoutSettings.country,
                  MNO: payoutSettings.mobileMoneyDetails.MNO,
                  msisdn: payoutSettings.mobileMoneyDetails.msisdn,
                  reference: `milestone_${milestone.id}_${Date.now()}`,
                  webhookUrl: `${process.env.BACKEND_URL}/startbutton/webhook`,
                  recipientFirstName: payoutSettings.mobileMoneyDetails.recipientFirstName,
                  recipientLastName: payoutSettings.mobileMoneyDetails.recipientLastName
                });
              } else {
                return reply
                  .status(400)
                  .send(errorMessage("Invalid payout method or missing payout details"));
              }

              if (!transferResult.success) {
                return reply
                  .status(400)
                  .send(errorMessage(`Payout failed: ${transferResult.error}`));
              }

              // Update contractor's payout history
              const payoutHistory = contractor.startButtonPayoutHistory || [];
              payoutHistory.push({
                transferId: transferResult.transferId,
                amount: amount,
                currency: payoutSettings.currency,
                method: payoutSettings.preferredMethod,
                status: transferResult.status,
                createdAt: new Date()
              });
              
              await entityManager.update('User', contractor.id, {
                startButtonPayoutHistory: payoutHistory
              });

            } catch (error: any) {
              return reply
                .status(400)
                .send(errorMessage(`Payout transfer failed: ${error.message}`));
            }

            transactionData = {
              milestone: milestone,
              amount: amount,
              stripePaymentId: transferResult.transferId, // Use transfer ID from StartButton
              user: client,
              recipient: contractor,
              status: MilestoneTransactionStatus.PAID,
              paymentType: isPartialPaymentReleased ? MilestonePaymentType.PARTIAL : MilestonePaymentType.FULL,
            };
          } else {
            // 2. Stripe payment logic for non-startButton payments
            if (!process.env.STRIPE_SECRET_KEY) {
              return reply
                .status(400)
                .send(errorMessage("Stripe secret key not configured"));
            }
            const stripe = new Stripe(config.stripeSecretKey, {
              apiVersion: "2025-04-30.basil",
            });

            const amountInCents = Math.round(amount * 100);

            // 3. Transfer funds from platform to contractor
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
              return reply
                .status(400)
                .send(errorMessage(stripeError.message || "Stripe transfer failed"));
            }

            transactionData = {
              milestone: milestone,
              amount: amount,
              stripePaymentId: transfer.id,
              user: client,
              recipient: contractor,
              status: MilestoneTransactionStatus.PAID,
              paymentType: isPartialPaymentReleased ? MilestonePaymentType.PARTIAL : MilestonePaymentType.FULL,
            };
          }

          // Record transaction for client (payer)
          await entityManager.getRepository(MilestoneTransaction).save(transactionData);

          const updatedMilestone = await payMilestone({ entityManager })({
            milestoneId: milestone.id,
            payload,
            state: isPartialPaymentReleased
              ? PAYMENT_AND_DISPUTE_STATE.PARTIAL
              : PAYMENT_AND_DISPUTE_STATE.COMPLETED,
            paymentAndDisputeId: milestone.paymentAndDispute
              ? milestone.paymentAndDispute.id
              : null,
          });

          await sendNotification({ entityManager, firebaseMessaging })({
            type: isPartialPaymentReleased
              ? NOTIFICATION_TYPE.MILESTONE_PAID_PARTIALLY
              : NOTIFICATION_TYPE.MILESTONE_PAID_COMPLETELY,
            actorId: req.authorizedUserId,
            recipientId: milestone.contractorId,
            jobId: milestone.jobId,
            milestoneId: milestone.id,
          });

          // send whatsapp notification to contractor
          await sendWhatsAppAlert(
            {
              phoneNumber: milestone.contractor.phoneNumber,
              template: "PAY_MILESTONE",
              receiverName: `${milestone.contractor.firstName} ${milestone.contractor.lastName || ""}`.trim(), // receiver_name
              appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/my-contracts/view/${milestone.jobId}` // app_link
            }
          );

          return reply.status(200).send({
            data: {
              ...buildMilestoneResource(updatedMilestone),
            },
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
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

function createJobSchema() {
  return {
    summary: "Pay Milestone",
    description: "Pay Milestone ",
    tags: ["milestone"],
    consumes: ["application/json"],
    produces: ["application/json"],

    params: jsonApi.object({
      properties: {
        milestoneId: { type: "string" },
      },
      required: ["milestoneId"],
    } as const),

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type("pay_milestone"),
            hasDeliveredReportsAndCertifications: { type: "string" },
            satisfiedWithMilestone: { type: "string" },
            fullPaymentReleased: { type: "string" },
            isCompleted: { type: "string" },
            hasWorkChecked: { type: "string" },
            isPartialPaymentReleased: { type: "boolean", default: false },
            amount: { type: "string" },
          },
          required: [
            "type",
            "hasDeliveredReportsAndCertifications",
            "satisfiedWithMilestone",
            "fullPaymentReleased",
            "isCompleted",
            "hasWorkChecked",
          ],
        } as const),
      },
      required: ["data"],
    } as const),

    response: {
      200: {
        description: "Milestone paid successfully",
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
