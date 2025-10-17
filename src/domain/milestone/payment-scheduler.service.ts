// services/payment-scheduler.service.ts
import { EntityManager } from "typeorm";
import { AutoReleasePaymentService } from "./auto-release-payment.service";
import * as cron from 'node-cron';

export class PaymentSchedulerService {
  private static isRunning = false;

  // Initialize the scheduler with Firebase Messaging
  static initializeScheduler(entityManager: EntityManager, firebaseMessaging?: any) {
    console.log("Initializing payment auto-release scheduler...");

    // Set Firebase Messaging instance in AutoReleasePaymentService
    if (firebaseMessaging) {
      AutoReleasePaymentService.setFirebaseMessaging(firebaseMessaging);
    } else {
      console.warn("Firebase Messaging not provided to scheduler - push notifications will be disabled");
    }

    // Run auto-release check daily at 9 AM
    cron.schedule('0 9 * * *', async () => {
      if (this.isRunning) {
        console.log("Auto-release job already running, skipping...");
        return;
      }

      this.isRunning = true;
      console.log("Running daily auto-release payment check...");

      try {
        const result = await AutoReleasePaymentService.processAutoReleasePayments(entityManager);
        console.log("Auto-release check completed:", result);
      } catch (error) {
        console.error("Error during auto-release check:", error);
      } finally {
        this.isRunning = false;
      }
    }, {
      scheduled: true,
      timezone: "UTC"
    });

    // Run reminder check daily at 10 AM (1 hour after auto-release)
    cron.schedule('0 10 * * *', async () => {
      console.log("Running daily auto-release reminder check...");

      try {
        const result = await AutoReleasePaymentService.sendAutoReleaseReminders(entityManager);
        console.log("Auto-release reminder check completed:", result);
      } catch (error) {
        console.error("Error during auto-release reminder check:", error);
      }
    }, {
      scheduled: true,
      timezone: "UTC"
    });

    console.log("Payment scheduler initialized successfully");
  }

  // Manual trigger for testing
  static async triggerAutoRelease(entityManager: EntityManager, testMode: boolean = false) {
    if (this.isRunning && !testMode) {
      throw new Error("Auto-release job is already running");
    }

    this.isRunning = true;
    try {
      const result = await AutoReleasePaymentService.processAutoReleasePayments(entityManager, testMode);
      return result;
    } finally {
      this.isRunning = false;
    }
  }

  // Manual trigger for reminders
  static async triggerReminders(entityManager: EntityManager, testMode: boolean = false) {
    return await AutoReleasePaymentService.sendAutoReleaseReminders(entityManager, testMode);
  }

  // Get scheduler status
  static getSchedulerStatus() {
    return {
      isRunning: this.isRunning,
      scheduledJobs: cron.getTasks().size,
      message: this.isRunning ? "Scheduler is running" : "Scheduler is idle"
    };
  }

  // Method to update Firebase Messaging instance at runtime
  static setFirebaseMessaging(firebaseMessaging: any) {
    AutoReleasePaymentService.setFirebaseMessaging(firebaseMessaging);
  }
}