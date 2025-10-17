import Stripe from "stripe";
import type { EntityManager } from "typeorm";
import { Milestone, MILESTONE_STATE } from "../../../database/entity/Milestone";
import { config } from "../../../domain/token/key";
import { StartButtonService } from "../../../domain/startbutton/startbutton.service";
import { StartButtonPayoutService } from "../../../domain/startbutton/Transfer/StartButtonPayoutService";
import { findUser } from "../../../domain/user/findUser";
import { AppFastifyInstance } from "../../../openapi";
import { sendWhatsAppAlert } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export { registerCancelMilestoneController };

function registerCancelMilestoneController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/milestone/:milestoneId/cancel",
      schema: cancelMilestoneSchema(),
      handler: async (req, reply) => {
        try {
          const { milestoneId } = req.params as { milestoneId: string };
          const milestone = await entityManager.getRepository(Milestone).findOne({
            where: { id: milestoneId },
            relations: ["job", "job.author"],
          });
          if (!milestone) {
            return reply.status(404).send({
              errors: [
                { title: "Milestone not found", detail: "Milestone not found" },
              ],
            });
          }
          if (!milestone.paymentId) {
            return reply.status(400).send({
              errors: [
                { title: "No payment session found for this milestone", detail: "No payment session found for this milestone" },
              ],
            });
          }

          let refundResult: any;

          if (milestone.paymentMethodProvider === "stripe") {
            const stripe = new Stripe(config.stripeSecretKey, {
              apiVersion: "2025-04-30.basil",
            });
            // 1. Retrieve the checkout session
            const checkoutSession = await stripe.checkout.sessions.retrieve(milestone.paymentId);
            if (!checkoutSession.payment_intent) {
              return reply.status(400).send({
                errors: [
                  { title: "No payment intent found in checkout session", detail: "No payment intent found in checkout session" },
                ],
              });
            }
            // 2. Retrieve the payment intent
            const paymentIntent = await stripe.paymentIntents.retrieve(
              checkoutSession.payment_intent as string
            );
            // 3. Create a refund
            refundResult = await stripe.refunds.create({
              payment_intent: paymentIntent.id,
            });
          } else if (milestone.paymentMethodProvider === "startbutton") {
            // For StartButton payments, check transaction status first
            const transactionStatus = await StartButtonService.getTransactionDetails(milestone.paymentId);
            
            if (!transactionStatus.success) {
              return reply.status(400).send({
                errors: [
                  { title: "Transaction not found", detail: `StartButton transaction not found: ${transactionStatus.message}` },
                ],
              });
            }

            // Get the client (who paid) to refund to their payout settings
            const client = await findUser({ entityManager })(milestone.job.authorId);
            if (!client?.startButtonPayoutSettings) {
              // Fallback to manual processing if no payout settings
              refundResult = {
                id: `refund_${milestone.paymentId}`,
                status: "requires_manual_processing",
                amount: transactionStatus.amount,
                currency: transactionStatus.currency,
                payment_reference: milestone.paymentId,
                message: "StartButton refund requires manual processing - client has no payout settings configured"
              };
            } else {
              // Attempt automatic refund using transfer API
              try {
                const payoutSettings = client.startButtonPayoutSettings;
                const refundAmount = transactionStatus.amount; // Amount already in main units
                let transferResult: any;

                if (payoutSettings.preferredMethod === 'bank' && payoutSettings.bankDetails) {
                  // Bank transfer refund
                  transferResult = await StartButtonPayoutService.transferToBank({
                    amount: refundAmount,
                    currency: payoutSettings.currency,
                    country: payoutSettings.country,
                    bankCode: payoutSettings.bankDetails.bankCode,
                    accountNumber: payoutSettings.bankDetails.accountNumber,
                    accountName: payoutSettings.bankDetails.accountName,
                    reference: `refund_${milestone.id}_${Date.now()}`,
                    webhookUrl: `${process.env.BACKEND_URL}/startbutton/webhook`
                  });
                } else if (payoutSettings.preferredMethod === 'mobile_money' && payoutSettings.mobileMoneyDetails) {
                  // Mobile money refund
                  transferResult = await StartButtonPayoutService.transferToMobileMoney({
                    amount: refundAmount,
                    currency: payoutSettings.currency,
                    country: payoutSettings.country,
                    MNO: payoutSettings.mobileMoneyDetails.MNO,
                    msisdn: payoutSettings.mobileMoneyDetails.msisdn,
                    reference: `refund_${milestone.id}_${Date.now()}`,
                    webhookUrl: `${process.env.BACKEND_URL}/startbutton/webhook`,
                    recipientFirstName: payoutSettings.mobileMoneyDetails.recipientFirstName,
                    recipientLastName: payoutSettings.mobileMoneyDetails.recipientLastName
                  });
                } else {
                  throw new Error("Invalid payout method or missing payout details");
                }

                if (transferResult.success) {
                  // Update client's payout history (including refunds)
                  const payoutHistory = client.startButtonPayoutHistory || [];
                  payoutHistory.push({
                    transferId: transferResult.transferId,
                    amount: refundAmount,
                    currency: payoutSettings.currency,
                    method: payoutSettings.preferredMethod,
                    status: `refund_${transferResult.status}`,
                    createdAt: new Date()
                  });
                  client.startButtonPayoutHistory = payoutHistory;
                  await entityManager.save(client);

                  refundResult = {
                    id: transferResult.transferId,
                    status: "processing",
                    amount: refundAmount,
                    currency: payoutSettings.currency,
                    payment_reference: milestone.paymentId,
                    message: `StartButton refund initiated via ${payoutSettings.preferredMethod}`,
                    transfer_id: transferResult.transferId
                  };
                } else {
                  throw new Error(transferResult.error || "Transfer failed");
                }
              } catch (error: any) {
                console.error("StartButton refund transfer failed:", error.message);
                
                // Fallback to manual processing
                refundResult = {
                  id: `refund_${milestone.paymentId}`,
                  status: "requires_manual_processing",
                  amount: transactionStatus.amount,
                  currency: transactionStatus.currency,
                  payment_reference: milestone.paymentId,
                  message: `StartButton automatic refund failed: ${error.message}. Manual processing required.`,
                  error: error.message
                };
              }
            }
          } else if (milestone.paymentMethodProvider === "paystack") {
            // Handle PayStack refunds here if needed
            return reply.status(400).send({
              errors: [
                { title: "Refund not supported", detail: "PayStack refunds not implemented yet" },
              ],
            });
          } else {
            return reply.status(400).send({
              errors: [
                { title: "Unsupported payment provider", detail: `Refunds not supported for payment provider: ${milestone.paymentMethodProvider}` },
              ],
            });
          }

          // Update milestone state after successful cancellation/refund
          milestone.state = MILESTONE_STATE.CANCELLED; // Reset to active state so user can retry payment
          milestone.paymentStatus = "cancelled";
          milestone.paymentId = null; // Clear payment ID since payment was cancelled
          milestone.paymentDetailRequest = null; // Clear payment details
          await entityManager.save(Milestone, milestone);

          // Send WhatsApp Notification to job author
          await sendWhatsAppAlert(
            {
              phoneNumber: milestone.job.author.phoneNumber,
              template: "CANCEL_MILESTONE",
              receiverName: `${milestone.job.author.firstName} ${milestone.job.author.lastName || ""}`.trim(), // receiver_name
              appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/my-contracts/view/${milestone.job.id}` // app_link
            }
          )
          return reply.status(200).send({
            data: {
              refund: refundResult,
              message: "Milestone payment refunded successfully",
            },
          });
        } catch (error: any) {
          return reply.status(400).send({
            errors: [
              {
                title: error.message || "Something went wrong",
                detail: error.message || "Something went wrong",
              },
            ],
          });
        }
      },
    });
  };
}

function cancelMilestoneSchema() {
  return {
    summary: "Cancel Milestone and Refund Payment",
    description: "Cancel a milestone and refund the payment via Stripe.",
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
        description: "Milestone payment refunded successfully",
        ...jsonApi.object({
          properties: {
            data: {
              type: "object",
              properties: {
                refund: { type: "object" },
                message: { type: "string" },
              },
              required: ["refund", "message"],
            },
          },
          required: ["data"],
        } as const),
      },
      404: jsonApi.errorResponse("Milestone not found"),
      400: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  };
}
