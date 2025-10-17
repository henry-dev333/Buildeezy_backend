import { EntityManager, In } from "typeorm";
import { MessageChannels } from "../../database/entity/MessageChannels";
import { FirebaseError } from "firebase-admin";
import {
  Messaging as FirebaseMessaging,
  MulticastMessage as FirebaseMulticastMessage,
} from "firebase-admin/messaging";
import { findUser } from '../../domain/user/findUser';
import { buildContentUrl } from '../../routes/resources/urls';
import { PushDevice } from '../../database/entity/PushDevice';
import { zip } from '../../utility/commonFunction'
import { Notification, NOTIFICATION_TYPE } from '../../database/entity/Notifications';

export type MessageChannelArgs = {
  user1: number;
  user2: number;
  channelName: string;
};

export type UserInfoArgs = {
  user1: number;
  user2: number;
};

export type notifyMessageArgs = {
  actorId: number;
  recipientId: number;
  content: string;
}

export function createChannel({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ payload }: { payload: MessageChannelArgs }) => {
    return await entityManager.save(MessageChannels, {
      user1Id: { id: payload.user1 },
      user2Id: { id: payload.user2 },
      channelName: payload.channelName,
    });
  };
}

export function checkChannelExists({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ userInfo }: { userInfo: UserInfoArgs }) => {
    const result = await entityManager.query(
      `SELECT COUNT(*) as count FROM message_channels
        WHERE (user1_id = ? AND user2_id = ?)
        OR (user1_id = ? AND user2_id = ?)`,
      [userInfo.user1, userInfo.user2, userInfo.user2, userInfo.user1]
    );

    const channelCount = parseInt(result[0].count, 10);

    return channelCount > 0;
  };
}

export function getUserChannels({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ userId }: { userId: number }) => {
    const messageChannelsRepo = entityManager.getRepository(MessageChannels);
    const userMessageChannels = await messageChannelsRepo.find({
      where: [{ user1Id: { id: userId } }, { user2Id: { id: userId } }],
    });
    return {
      channels: userMessageChannels.map((channel) => channel.channelName),
    };
  };
}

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
  recipientId: number;
  pushNotification: PushNotification;
};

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


export function notifyMessage({
  entityManager,
  firebaseMessaging,
}: {
  entityManager: EntityManager;
  firebaseMessaging: FirebaseMessaging;
}) {
  return async ({
    actorId,
    recipientId,
    content,
  }: notifyMessageArgs) => {
    const actor = actorId ? await findUser({ entityManager })(actorId) : null;
    const recipient = recipientId
      ? await findUser({ entityManager })(recipientId)
      : null;

    const NotificationsRepo = entityManager.getRepository(Notification);

    await NotificationsRepo.save(
      NotificationsRepo.create({
        recipientId: recipientId,
        type: NOTIFICATION_TYPE.MESSAGE_RECEIVED,
        actorId: actorId,
        messageContent: content
      })
    );

    await sendPushNotification({ entityManager, firebaseMessaging })({
      recipientId,
      pushNotification: {
        message: buildNotificationMessage({
          actorName: actor ? `${actor?.firstName} ${actor?.lastName}` : "",
          recipientName: recipient
            ? `${recipient?.firstName} ${recipient?.lastName}`
            : "",
          imageUrl: buildContentUrl({ key: actor?.avatar || "default.png" }),
          title: actor ? `${actor?.firstName} ${actor?.lastName}` : "",
          content: content
        }),
      },
    });
  }
};

function sendPushNotification({
  entityManager,
  firebaseMessaging,
}: {
  entityManager: EntityManager;
  firebaseMessaging: FirebaseMessaging;
}) {
  return async ({
    recipientId,
    pushNotification,
  }: SendPushNotification) => {
    const recipientDevices = await entityManager.findBy(PushDevice, {
      ownerId: recipientId,
    });

    if (recipientDevices.length === 0) {
      console.log("Devices Not found");
      return;
    }

    const registrationTokens = recipientDevices.map(
      ({ registrationToken }) => registrationToken
    );

    const sendResult = await firebaseMessaging.sendEachForMulticast({
      ...buildFirebaseMessage(pushNotification),
      tokens: registrationTokens,
    });

    console.log("Send Result: ", sendResult);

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

function buildNotificationMessage({
  actorName,
  recipientName,
  imageUrl,
  title,
  content,
}: {
  actorName: string;
  recipientName: string;
  imageUrl: string;
  title?: string;
  content?: string;
}) {
  return {
    title: {
      translationId: "NOTIFICATION_MESSAGE_RECEIVED_TITLE",
      parameters: [recipientName],
      fallback: `New message from ${recipientName}`,
    },
    body: {
      translationId: "NOTIFICATION_MESSAGE_RECEIVED_BODY",
      parameters: [actorName],
      fallback: content,
    },
    imageUrl,
  };
}

function buildFirebaseMessage(
  pushNotification: PushNotification,
): Omit<FirebaseMulticastMessage, "tokens"> {
  const { message, data } = pushNotification;
  return {
    data: {
      ...data
    },
    notification: message && {
      title: message.title?.fallback,
      body: message.body.fallback,
      imageUrl: message.imageUrl,
    },
  };
}
1