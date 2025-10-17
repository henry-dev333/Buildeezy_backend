import type { EntityManager } from "typeorm";
import { FastifyInstance } from "fastify";
import PubnubService from "../../domain/pubnub/pubnub.service";
import { createChannel, getUserChannels, checkChannelExists } from '../../domain/messageChannels/messageChannel.service';
import {
  createPubnubRoomSchema,
  getPubnubRoomSchema,
  getPubnubRoomsSchema,
} from "./schema/pubnub.schema";

export { registerPubnubController };

function registerPubnubController(app: FastifyInstance, entityManager: EntityManager) {
  // Create a PubNub room
  app.typedRoute({
    method: "POST",
    url: "/pubnub/grant-room",
    schema: createPubnubRoomSchema(),
    handler: async (req, reply) => {
      const { roomName, user1, user2 } = req.body;
      try {
        const result = await PubnubService.grantRoom(roomName, user1, user2);
        const isChannelExist = await checkChannelExists({entityManager})({
          userInfo: {
            user1: parseInt(user1),
            user2: parseInt(user2),
          }
        });
        if(!isChannelExist) {
          createChannel({ entityManager })({
            payload: {
              user1: parseInt(user1),
              user2: parseInt(user2),
              channelName: roomName,
          }})
        }
        reply.status(200).send(result);
      } catch (err) {
        reply.status(400).send({
          error: "Error creating PubNub room",
          message: err.message,
        });
      }
    },
  });

  // Get a PubNub room and member tokens
  app.typedRoute({
    method: "GET",
    url: "/pubnub/room/:roomName",
    schema: getPubnubRoomSchema(),
    handler: async (req, reply) => {
      const { roomName } = req.params as { roomName: string };
      try {
        const result = await PubnubService.getRoom(roomName);
        reply.status(200).send(result);
      } catch (err) {
        reply.status(404).send({
          error: "Error getting PubNub room",
          message: err.message,
        });
      }
    },
  });

  // Get all room names granted for the user
  app.typedRoute({
    method: "GET",
    url: "/pubnub/rooms",
    schema: getPubnubRoomsSchema(),
    handler: async (req, reply) => {
      const userId = req.authorizedUserId 
      try {
        const result = await getUserChannels({entityManager})({userId: userId});
        reply.status(200).send(result); 
      } catch (err) {
        reply.status(404).send({
          error: "Error getting PubNub room",
          message: err.message,
        });
      }
    }
  })
}

export default registerPubnubController;
