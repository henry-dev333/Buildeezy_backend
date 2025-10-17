import { EntityManager, In } from "typeorm";
import {
  NOTIFICATION_TYPE,
  Notification,
} from "../../database/entity/Notifications";
import { FirebaseError } from "firebase-admin";
import {
  Messaging as FirebaseMessaging,
  MulticastMessage as FirebaseMulticastMessage,
} from "firebase-admin/messaging";
import { PushDevice } from "../../database/entity/PushDevice";
import { zip } from "../../utility/commonFunction";
import { findUser } from "../user/findUser";
import { buildContentUrl } from "../../routes/resources/urls";

export {
  sendNotification,
  FirebaseMessaging,
  buildNotificationMessage,
  sendPushNotification,
};

export type NotificationArgs = {
  type: NOTIFICATION_TYPE;
  recipientId: number;
  actorId?: number;
  jobId?: string;
  bidId?: string;
  title?: string;
  milestoneId?: string;
  bidInvitationId?: string;
  ratingId?: number;
  message?: string; // Add this line
  amount?: string; // Add this for auto-release notifications
};

interface PushText {
  /** Id of the translation string used to render the text */
  translationId: string;
  /** Parameters used in the translation string */
  parameters: string[];
  /** Text used in case the app doesn't have the specified translation string */
  fallback: string;
}

interface PushNotificationMessage {
  body: PushText;
  title?: PushText;
  imageUrl?: string;
}

type PushNotificationData = Record<string, string>;

type PushNotification =
  | { message: PushNotificationMessage; data?: PushNotificationData }
  | { message?: undefined; data: PushNotificationData };

type SendPushNotification = {
  notificationId: string;
  recipientId: number;
  pushNotification: PushNotification;
};

function sendNotification({
  entityManager,
  firebaseMessaging,
}: {
  entityManager: EntityManager;
  firebaseMessaging: FirebaseMessaging;
}) {
  const NotificationsRepo = entityManager.getRepository(Notification);

  return async ({
    type,
    recipientId,
    actorId,
    jobId,
    bidId,
    title,
    milestoneId,
    bidInvitationId,
    ratingId,
  }: NotificationArgs) => {
    
    const actor = actorId ? await findUser({ entityManager })(actorId) : null;
    const recipient = recipientId
      ? await findUser({ entityManager })(recipientId)
      : null;

    const notification = await NotificationsRepo.save(
      NotificationsRepo.create({
        recipientId: recipientId,
        type,
        actorId: actorId,
        jobId,
        bidId,
        milestoneId,
        bidInvitationId,
        ratingId,
      })
    );

    const data = bidInvitationId
      ? { jobId, bidId, bidInvitationId }
      : ratingId
      ? { jobId, ratingId: ratingId.toString() }
      : bidId
      ? { jobId, bidId }
      : milestoneId
      ? { milestoneId, jobId }
      : { jobId };
    await sendPushNotification({ entityManager, firebaseMessaging })({
      recipientId,
      notificationId: notification.id,
      pushNotification: {
        message: buildNotificationMessage({
          actorName: actor ? `${actor?.firstName} ${actor?.lastName}` : "",
          recipientName: recipient
            ? `${recipient?.firstName} ${recipient?.lastName}`
            : "",
          type,
          imageUrl: buildContentUrl({ key: actor?.avatar || "default.png" }),
          title,
        }),
        data,
      },
    });
  };
}

function buildNotificationMessage({
  actorName,
  recipientName,
  type,
  imageUrl,
  title,
  amount,
  messageContent,
}: {
  actorName: string;
  recipientName: string;
  type: NOTIFICATION_TYPE;
  imageUrl: string;
  title?: string;
  amount?: string;
  messageContent?: string;
}) {
  switch (type) {
    case NOTIFICATION_TYPE.REVIEW_RECEIVED:
      return {
        title: {
          translationId: "NOTIFICATION_REVIEW_RECEIVED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_REVIEW_RECEIVED_BODY",
          parameters: [actorName],
          fallback: `${actorName} has left a review on your profile.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.BID_INVITATION_SENT:
      return {
        title: {
          translationId: "NOTIFICATION_BID_INVITE_SENT_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_BID_INVITE_SENT_BODY",
          parameters: [actorName],
          fallback: `${actorName} has invited you to bid on a job.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.BID_INVITATION_ACCEPTED:
      return {
        title: {
          translationId: "NOTIFICATION_BID_INVITE_ACCEPTED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_BID_INVITE_ACCEPTED_BODY",
          parameters: [actorName],
          fallback: `${actorName} has accepted your invitation to bid on the job.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.BID_INVITATION_REJECTED:
      return {
        title: {
          translationId: "NOTIFICATION_BID_INVITE_REJECTED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_BID_INVITE_REJECTED_BODY",
          parameters: [actorName],
          fallback: `${actorName} has rejected your invitation to bid on the job.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.BID_INVITATION_EXPIRED:
      return {
        title: {
          translationId: "NOTIFICATION_BID_INVITE_EXPIRED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_BID_INVITE_EXPIRED_BODY",
          parameters: [actorName],
          fallback: `${actorName} did not respond, and your invitation has now expired.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.JOB_UPDATED:
      return {
        title: {
          translationId: "NOTIFICATION_JOB_UPDATED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_JOB_UPDATED_BODY",
          parameters: [actorName],
          fallback: `The job you have bid on has been updated by ${actorName}.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.BID_POSTED:
      return {
        title: {
          translationId: "NOTIFICATION_BID_POSTED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_BID_POSTED_BODY",
          parameters: [actorName],
          fallback: `${actorName} has posted a new bid on your job!`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.BID_ACCEPTED:
      return {
        title: {
          translationId: "NOTIFICATION_BID_ACCEPTED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_BID_ACCEPTED_BODY",
          parameters: [actorName],
          fallback: `Your bid has been accepted by ${actorName}!`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.BID_REJECTED:
      return {
        title: {
          translationId: "NOTIFICATION_BID_REJECTED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_BID_REJECTED_BODY",
          parameters: [actorName],
          fallback: `Your bid has been rejected by ${actorName}.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.BID_UPDATED:
      return {
        title: {
          translationId: "NOTIFICATION_BID_UPDATED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_BID_UPDATED_BODY",
          parameters: [actorName],
          fallback: `${actorName} has updated their bid on your job.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.BID_CANCELLED:
      return {
        title: {
          translationId: "NOTIFICATION_BID_CANCELLED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_BID_CANCELLED_BODY",
          parameters: [actorName],
          fallback: `${actorName} withdrew the bid from your job.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.JOB_COMPLETED:
      return {
        title: {
          translationId: "NOTIFICATION_JOB_COMPLETED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_JOB_COMPLETED_BODY",
          parameters: [actorName],
          fallback: `Your job ${title} has been successfully completed.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.JOB_DELETED:
      return {
        title: {
          translationId: "NOTIFICATION_JOB_DELETED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_JOB_DELETED_BODY",
          parameters: [actorName],
          fallback: `The job you have bid on has been deleted by ${actorName}.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.MILESTONE_CREATED:
      return {
        title: {
          translationId: "NOTIFICATION_MILESTONE_CREATED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_MILESTONE_CREATED_BODY",
          parameters: [actorName],
          fallback: `${actorName} created milestone for your job.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.MILESTONE_UPDATED:
      return {
        title: {
          translationId: "NOTIFICATION_MILESTONE_UPDATED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_MILESTONE_UPDATED_BODY",
          parameters: [actorName],
          fallback: `${actorName} updated milestone for your job.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.MILESTONE_ACCEPTED:
      return {
        title: {
          translationId: "NOTIFICATION_MILESTONE_ACCEPTED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_MILESTONE_ACCEPTED_BODY",
          parameters: [actorName],
          fallback: `${actorName} accepted milestone created by you.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.MILESTONE_REJECTED:
      return {
        title: {
          translationId: "NOTIFICATION_MILESTONE_REJECTED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_MILESTONE_REJECTED_BODY",
          parameters: [actorName],
          fallback: `${actorName} rejected milestone created by you.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.MILESTONE_PAID_COMPLETELY:
      return {
        title: {
          translationId: "NOTIFICATION_MILESTONE_PAID_COMPLETELY_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_MILESTONE_PAID_COMPLETELY_BODY",
          parameters: [actorName],
          fallback: `${actorName} has paid the milestone for your job. The payment is currently being processed.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.MILESTONE_PAID_PARTIALLY:
      return {
        title: {
          translationId: "NOTIFICATION_MILESTONE_PAID_PARTIALLY_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_MILESTONE_PAID_PARTIALLY_BODY",
          parameters: [actorName],
          fallback: `${actorName} has partially paid a milestone amount of ${amount} for your job. The payment is currently being processed.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.MILESTONE_IN_DISPUTE:
      return {
        title: {
          translationId: "NOTIFICATION_MILESTONE_IN_DISPUTE_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_MILESTONE_IN_DISPUTE_BODY",
          parameters: [actorName],
          fallback: `${actorName} has raised a dispute regarding the milestone. Please review and take necessary action to resolve it.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.PAYMENT_REQUESTED:
      return {
        title: {
          translationId: "NOTIFICATION_PYMENT_REQUESTED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_PYMENT_REQUESTED_BODY",
          parameters: [actorName],
          fallback: `${actorName} has requested payment for milestone. Please review and take necessary action.`,
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.MESSAGE_RECEIVED:
      return {
        title: {
          translationId: "NOTIFICATION_MESSAGE_RECEIVED_TITLE",
          parameters: [actorName],
          fallback: `New message from ${actorName}`,
        },
        body: {
          translationId: "NOTIFICATION_MESSAGE_RECEIVED_BODY",
          parameters: [],
          fallback: messageContent || "",
        },
        imageUrl,
      };
    case NOTIFICATION_TYPE.AUTO_RELEASE_REMINDER:
      return {
        title: {
          translationId: "NOTIFICATION_AUTO_RELEASE_REMINDER_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_AUTO_RELEASE_REMINDER_BODY",
          parameters: [amount || ""],
          fallback: `Payment of ${
            amount || "milestone amount"
          } will be auto-released in 24 hours. Please review and take action.`,
        },
        imageUrl,
      };

    case NOTIFICATION_TYPE.PAYMENT_AUTO_RELEASED:
      return {
        title: {
          translationId: "NOTIFICATION_PAYMENT_AUTO_RELEASED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_PAYMENT_AUTO_RELEASED_BODY",
          parameters: [amount || ""],
          fallback: `Payment of ${
            amount || "milestone amount"
          } has been automatically released due to no response within 7 days.`,
        },
        imageUrl,
      };

    case NOTIFICATION_TYPE.MILESTONE_AUTO_RELEASED:
      return {
        title: {
          translationId: "NOTIFICATION_MILESTONE_AUTO_RELEASED_TITLE",
          parameters: [recipientName],
          fallback: recipientName,
        },
        body: {
          translationId: "NOTIFICATION_MILESTONE_AUTO_RELEASED_BODY",
          parameters: [amount || ""],
          fallback: `Your payment of ${
            amount || "milestone amount"
          } has been automatically released. The funds are now available.`,
        },
        imageUrl,
      };
    default:
      console.warn(`⚠️ Unknown notification type received: ${type}`);
      return {
        title: {
          translationId: "NOTIFICATION_UNKNOWN_TITLE",
          parameters: [],
          fallback: "Notification",
        },
        body: {
          translationId: "NOTIFICATION_UNKNOWN_BODY",
          parameters: [],
          fallback: `You have received a new notification of type: ${type}`,
        },
        imageUrl: buildContentUrl({ key: "default.png" }),
      };
  }
}

function sendPushNotification({
  entityManager,
  firebaseMessaging,
}: {
  entityManager: EntityManager;
  firebaseMessaging: FirebaseMessaging;
}) {
  return async ({
    notificationId,
    recipientId,
    pushNotification,
  }: SendPushNotification) => {
    const recipientDevices = await entityManager.findBy(PushDevice, {
      ownerId: recipientId,
    });

    if (recipientDevices.length === 0) {
      return;
    }

    const registrationTokens = recipientDevices.map(
      ({ registrationToken }) => registrationToken
    );

    const sendResult = await firebaseMessaging.sendEachForMulticast({
      ...buildFirebaseMessage(pushNotification, { notificationId }),
      tokens: registrationTokens,
    });

    const responses = sendResult.responses as FirebaseSendResponse[];
    const responseDevicePairs = zip(responses, recipientDevices);

    const invalidDeviceIds = responseDevicePairs
      .filter(([response]) => {
        return (
          !response.success &&
          isRegistrationTokenInvalid(
            response as {
              success: false;
              error: { errorInfo: FirebaseError };
            }
          )
        );
      })
      .map(([, device]) => device.id);

    await entityManager.delete(PushDevice, { id: In(invalidDeviceIds) });
  };
}

function buildFirebaseMessage(
  pushNotification: PushNotification,
  { notificationId, badge }: { notificationId: string; badge?: number }
): Omit<FirebaseMulticastMessage, "tokens"> {
  const { message, data } = pushNotification;
  return {
    data: {
      ...data,
      notificationId,
    },
    notification: message && {
      title: message.title?.fallback,
      body: message.body.fallback,
      imageUrl: message.imageUrl,
    },
  };
}

type FirebaseSendResponse =
  | { success: true; messageId: string }
  | { success: false; error: { errorInfo: FirebaseError } };

function isRegistrationTokenInvalid(sendError: {
  success: false;
  error: { errorInfo: FirebaseError };
}) {
  return [
    "messaging/invalid-recipient",
    "messaging/invalid-registration-token",
    "messaging/registration-token-not-registered",
    "messaging/invalid-argument",
  ].includes(sendError.error.errorInfo.code);
}
