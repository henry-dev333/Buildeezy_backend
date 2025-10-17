import type { EntityManager } from "typeorm";
import { createNotifyMessagesSchema } from './notifyMessage.schema'
import { FastifyInstance } from "fastify";
import { findUser } from '../../domain/user/findUser';
import { notifyMessage } from '../../domain/messageChannels/messageChannel.service'

export { registerNotifyMessageController };

import {
    Messaging as FirebaseMessaging
} from "firebase-admin/messaging";

function registerNotifyMessageController(app: FastifyInstance, entityManager: EntityManager, firebaseMessaging: FirebaseMessaging) {
    app.typedRoute({
        method: "POST",
        url: "/message/notify-user",
        schema: createNotifyMessagesSchema(),
        handler: async (req, reply) => {
            const { fromUser, toUser, content } = req.body;
            try {
                const fromUserInfo = await findUser({ entityManager })(fromUser);
                if (!fromUserInfo) {
                    return reply
                        .status(400)
                        .send({
                            error: "Error Sending Notification",
                            message: 'From User Not Found',
                        })
                }
                const toUserInfo = await findUser({ entityManager })(fromUser);
                if (!toUserInfo) {
                    return reply
                        .status(400)
                        .send({
                            error: "Error Sending Notification",
                            message: 'To User Not Found',
                        })
                }

                await notifyMessage({ entityManager, firebaseMessaging })({
                    actorId: fromUser,
                    recipientId: toUser,
                    content: content
                })

                return reply.status(204).send()
            } catch (err) {
                reply.status(400).send({
                    error: "Error Notifying the user",
                    message: err.message,
                });
            }
        }
    })
}

function errorMessage(message: string) {
    return {
        errors: [
            {
                title: message,
                detail: message,
            },
        ],
    }
}