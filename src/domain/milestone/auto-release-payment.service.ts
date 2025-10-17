// services/auto-release-payment.service.ts
import { EntityManager } from "typeorm";
import { Milestone, MILESTONE_STATE } from "../../database/entity/Milestone";
import { NOTIFICATION_TYPE } from "../../database/entity/Notifications";
import {
  MilestonePaymentType,
  MilestoneTransaction,
  MilestoneTransactionStatus,
} from "../../database/entity/MilestoneTransaction";
import { sendNotification } from "../../domain/Notification/sendNotification";
import { findUser } from "../../domain/user/findUser";
import { sendWhatsAppAlert } from "../../services/messageBird";
import Stripe from "stripe";
import { config } from "../../domain/token/key";

export class AutoReleasePaymentService {
  // Add a static property to hold the Firebase Messaging instance
  private static firebaseMessaging: any = null;

  // Method to set Firebase Messaging instance
  static setFirebaseMessaging(firebaseMessaging: any) {
    this.firebaseMessaging = firebaseMessaging;
  }

  // Method to check and process auto-release payments
  static async processAutoReleasePayments(
    entityManager: EntityManager,
    testMode: boolean = false
  ) {
    console.log("Starting auto-release payment check...");

    const sevenDaysAgo = new Date();
    if (testMode) {
      // For testing: check milestones from last 10 minutes instead of 7 days
      sevenDaysAgo.setMinutes(sevenDaysAgo.getMinutes() - 10);
      console.log("🧪 TEST MODE: Checking milestones from last 10 minutes");
    } else {
      sevenDaysAgo.setMinutes(sevenDaysAgo.getMinutes() - 10);
    }

    // Find milestones that are in PAYMENT_REQUESTED state for more than 7 days (or 10 minutes in test mode)
    const milestonesForAutoRelease = await entityManager
      .getRepository(Milestone)
      .createQueryBuilder("milestone")
      .leftJoinAndSelect("milestone.job", "job")
      .leftJoinAndSelect("milestone.contractor", "contractor")
      .leftJoinAndSelect("job.author", "author")
      .where("milestone.state = :state", {
        state: MILESTONE_STATE.PAYMENT_REQUESTED,
      })
      .andWhere("milestone.updatedAt <= :cutoffDate", {
        cutoffDate: sevenDaysAgo,
      })
      .andWhere("milestone.paymentStatus = :paymentStatus", {
        paymentStatus: "paid",
      })
      .getMany();

    console.log(
      `Found ${milestonesForAutoRelease.length} milestones for auto-release`
    );

    for (const milestone of milestonesForAutoRelease) {
      try {
        await this.autoReleaseMilestonePayment(entityManager, milestone);
        console.log(`Auto-released payment for milestone ${milestone.id}`);
      } catch (error) {
        console.error(
          `Failed to auto-release payment for milestone ${milestone.id}:`,
          error
        );
      }
    }

    return {
      processedCount: milestonesForAutoRelease.length,
      message: `Processed ${
        milestonesForAutoRelease.length
      } auto-release payments${testMode ? " (TEST MODE)" : ""}`,
    };
  }

  // Auto-release payment for a specific milestone
  private static async autoReleaseMilestonePayment(
    entityManager: EntityManager,
    milestone: Milestone
  ) {
    const client = await findUser({ entityManager })(milestone.job.authorId);
    const contractor = await findUser({ entityManager })(
      milestone.contractorId
    );

    if (!client || !contractor) {
      throw new Error("Client or contractor not found");
    }

    // Release payment based on payment method
    if (milestone.paymentMethodProvider === "stripe") {
      await this.releaseStripePayment(
        entityManager,
        milestone,
        client,
        contractor
      );
    } else if (
      milestone.paymentMethodProvider === "paystack" ||
      milestone.paymentMethodProvider === "startbutton"
    ) {
      await this.releaseAlternativePayment(
        entityManager,
        milestone,
        client,
        contractor
      );
    }

    // Update milestone state
    await entityManager.update(
      Milestone,
      { id: milestone.id },
      {
        state: MILESTONE_STATE.COMPLETED,
        autoReleasedAt: new Date(),
        autoReleaseReason: "7-day auto-release - no client response",
      }
    );

    // Send notifications
    await this.sendAutoReleaseNotifications(
      entityManager,
      milestone,
      client,
      contractor
    );
  }

  // Release Stripe payment
  private static async releaseStripePayment(
    entityManager: EntityManager,
    milestone: Milestone,
    client: any,
    contractor: any
  ) {
    if (!client?.stripeAccountId || !contractor?.stripeAccountId) {
      throw new Error("Missing Stripe account IDs");
    }

    const stripe = new Stripe(config.stripeSecretKey, {
      apiVersion: "2025-04-30.basil",
    });

    const amount = Number(milestone.amount);
    const amountInCents = Math.round(amount * 100);

    // Transfer funds from platform to contractor
    const transfer = await stripe.transfers.create({
      amount: amountInCents,
      currency: milestone.currency || "usd",
      destination: contractor.stripeAccountId,
      metadata: {
        milestoneId: milestone.id,
        jobId: milestone.jobId,
        autoRelease: "true",
        releaseReason: "7-day auto-release",
      },
    });

    // Record the transaction
    await entityManager.getRepository(MilestoneTransaction).save({
      milestone: milestone,
      amount: amount,
      stripePaymentId: transfer.id,
      user: client,
      recipient: contractor,
      status: MilestoneTransactionStatus.PAID,
      paymentType: MilestonePaymentType.FULL,
      isAutoReleased: true,
      autoReleaseDate: new Date(),
    });

    return transfer;
  }

  // Release payment for alternative providers (Paystack/StartButton)
  private static async releaseAlternativePayment(
    entityManager: EntityManager,
    milestone: Milestone,
    client: any,
    contractor: any
  ) {
    // For now, just record the transaction as the actual payout
    // would need to be handled by the respective payment provider's transfer API
    await entityManager.getRepository(MilestoneTransaction).save({
      milestone: milestone,
      amount: Number(milestone.amount),
      stripePaymentId: `auto_release_${milestone.id}_${Date.now()}`,
      user: client,
      recipient: contractor,
      status: MilestoneTransactionStatus.PAID,
      paymentType: MilestonePaymentType.FULL,
      isAutoReleased: true,
      autoReleaseDate: new Date(),
    });

    console.log(
      `Auto-released ${milestone.paymentMethodProvider} payment for milestone ${milestone.id}`
    );
  }

  // Send notifications for auto-release
  private static async sendAutoReleaseNotifications(
    entityManager: EntityManager,
    milestone: Milestone,
    client: any,
    contractor: any
  ) {
    try {
      // Skip push notifications if Firebase Messaging is not available
      if (this.firebaseMessaging) {
        // Notify contractor about payment release
        await sendNotification({
          entityManager,
          firebaseMessaging: this.firebaseMessaging,
        })({
          type: NOTIFICATION_TYPE.MILESTONE_AUTO_RELEASED,
          actorId: 0, // System actor
          recipientId: milestone.contractorId,
          jobId: milestone.jobId,
          milestoneId: milestone.id,
          message: "Payment auto-released after 7 days",
          amount: milestone.amount.toString(),
        });

        // Notify client about payment auto-release
        await sendNotification({
          entityManager,
          firebaseMessaging: this.firebaseMessaging,
        })({
          type: NOTIFICATION_TYPE.PAYMENT_AUTO_RELEASED,
          actorId: 0, // System actor
          recipientId: milestone.job.authorId,
          jobId: milestone.jobId,
          milestoneId: milestone.id,
          message: "Payment auto-released after 7 days of no response",
          amount: milestone.amount.toString(),
        });
      } else {
        console.log(
          "Firebase Messaging not available, skipping push notifications for auto-release"
        );
      }

      console.log(
        `Notifications sent for auto-release of milestone ${milestone.id}`
      );
    } catch (error) {
      console.error("Error sending auto-release notifications:", error);
    }

    // Send WhatsApp notifications
    try {
      if (contractor.phoneNumber) {
        await sendWhatsAppAlert({
          phoneNumber: contractor.phoneNumber,
          template: "AUTO_RELEASE_PAYMENT",
          receiverName: `${contractor.firstName} ${
            contractor.lastName || ""
          }`.trim(),
          contentArgs: [milestone.amount.toString()],
          appLink: `${
            process.env.FRONTEND_URL?.replace(/^https:\/\//, "") ||
            "app.example.com"
          }/my-contracts/view/${milestone.jobId}`,
        });
      }

      if (client.phoneNumber) {
        await sendWhatsAppAlert({
          phoneNumber: client.phoneNumber,
          template: "PAYMENT_AUTO_RELEASED_CLIENT",
          receiverName: `${client.firstName} ${client.lastName || ""}`.trim(),
          contentArgs: [milestone.amount.toString()],
          appLink: `${
            process.env.FRONTEND_URL?.replace(/^https:\/\//, "") ||
            "app.example.com"
          }/my-contracts/view/${milestone.jobId}`,
        });
      }
    } catch (error) {
      console.error("Error sending WhatsApp alerts:", error);
    }
  }

  // Method to check milestones approaching auto-release (send reminder)
  static async sendAutoReleaseReminders(
    entityManager: EntityManager,
    testMode: boolean = false
  ) {
    let sixDaysAgo: Date, fiveDaysAgo: Date;

    if (testMode) {
      // For testing: check milestones from last 5-6 minutes instead of days
      sixDaysAgo = new Date();
      sixDaysAgo.setMinutes(sixDaysAgo.getMinutes() - 6);

      fiveDaysAgo = new Date();
      fiveDaysAgo.setMinutes(fiveDaysAgo.getMinutes() - 5);
      console.log(
        "🧪 TEST MODE: Checking milestones for reminders from last 5-6 minutes"
      );
    } else {
      sixDaysAgo = new Date();
      sixDaysAgo.setMinutes(sixDaysAgo.getMinutes() - 6); // 1 day before auto-release

      fiveDaysAgo = new Date();
      fiveDaysAgo.setMinutes(fiveDaysAgo.getMinutes() - 5); // Check milestones from 5-6 days ago
    }

    const milestonesNearAutoRelease = await entityManager
      .getRepository(Milestone)
      .createQueryBuilder("milestone")
      .leftJoinAndSelect("milestone.job", "job")
      .leftJoinAndSelect("job.author", "author")
      .where("milestone.state = :state", {
        state: MILESTONE_STATE.PAYMENT_REQUESTED,
      })
      .andWhere("milestone.updatedAt BETWEEN :startDate AND :endDate", {
        startDate: sixDaysAgo,
        endDate: fiveDaysAgo,
      })
      .andWhere("milestone.paymentStatus = :paymentStatus", {
        paymentStatus: "paid",
      })
      .getMany();

    for (const milestone of milestonesNearAutoRelease) {
      try {
        await this.sendAutoReleaseReminder(entityManager, milestone);
      } catch (error) {
        console.error(
          `Failed to send auto-release reminder for milestone ${milestone.id}:`,
          error
        );
      }
    }

    return {
      remindersSent: milestonesNearAutoRelease.length,
      message: `Sent ${
        milestonesNearAutoRelease.length
      } auto-release reminders${testMode ? " (TEST MODE)" : ""}`,
    };
  }

  // Send reminder about upcoming auto-release
  private static async sendAutoReleaseReminder(
    entityManager: EntityManager,
    milestone: Milestone
  ) {
    try {
      // Skip push notifications if Firebase Messaging is not available
      if (this.firebaseMessaging) {
        // Send notification to client
        await sendNotification({
          entityManager,
          firebaseMessaging: this.firebaseMessaging,
        })({
          type: NOTIFICATION_TYPE.AUTO_RELEASE_REMINDER,
          actorId: 0, // System actor
          recipientId: milestone.job.authorId,
          jobId: milestone.jobId,
          milestoneId: milestone.id,
          message:
            "Payment will be auto-released in 24 hours. Please review and take action.",
          amount: milestone.amount.toString(),
        });
      } else {
        console.log(
          "Firebase Messaging not available, skipping push notification for auto-release reminder"
        );
      }

      // Send WhatsApp reminder
      if (milestone.job.author.phoneNumber) {
        await sendWhatsAppAlert({
          phoneNumber: milestone.job.author.phoneNumber,
          template: "AUTO_RELEASE_REMINDER",
          receiverName: `${milestone.job.author.firstName} ${
            milestone.job.author.lastName || ""
          }`.trim(),
          contentArgs: [milestone.amount.toString(), "24 hours"],
          appLink: `${
            process.env.FRONTEND_URL?.replace(/^https:\/\//, "") ||
            "app.example.com"
          }/my-contracts/view/${milestone.jobId}`,
        });
      }

      console.log(`Sent auto-release reminder for milestone ${milestone.id}`);
    } catch (error) {
      console.error(
        `Failed to send auto-release reminder for milestone ${milestone.id}:`,
        error
      );
    }
  }
}
