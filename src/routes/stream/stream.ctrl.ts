import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import StreamService from "../../domain/stream/stream.service";
import { jsonApi } from "../../utility/fastify-json-api-schema";
import {
  createChatRoomSchema,
  createLiveStreamChannelSchema,
  generateTokenSchema,
} from "./docs/stream.schema";

export { registerStreamController };

function registerStreamController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    
    // ✅ Main token endpoint for frontend (matches the guide requirements)
    app.typedRoute({
      method: "POST",
      url: "/get-token",
      schema: {
        body: {
          type: 'object',
          properties: {
            userId: { type: 'string' }
          },
          required: ['userId']
        } as const,
        response: {
          200: {
            type: 'object',
            properties: {
              token: { type: 'string' }
            }
          } as const,
          400: {
            type: 'object',
            properties: {
              error: { type: 'string' }
            }
          } as const,
          500: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' }
            }
          } as const
        }
      },
      handler: async (req, reply) => {
        const { userId } = req.body;
        
        if (!userId) {
          reply.status(400).send({ error: 'User ID is required' });
          return;
        }

        const hourInSecond = 3600 * 5;
        try {
          const token = await StreamService.generateToken(
            parseInt(userId),
            hourInSecond,
            entityManager
          );
          
          reply.status(200).send({ token });
        } catch (err: any) {
          reply.status(500).send({ 
            error: 'Failed to create token',
            message: err.message 
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/stream/generate-token",
      schema: generateTokenSchema(),
      handler: async (req, reply) => {
        const hourInSecond = 3600 * 5;
        try {
          const token = await StreamService.generateToken(
            req.authorizedUserId,
            hourInSecond,
            entityManager
          );
          reply.status(200).send({
            token: token,
          });
        } catch (err: any) {
          reply.status(500).send({
            error: "Error generating token",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/stream/generate-call-token",
      schema: {
        body: {
          type: 'object',
          properties: {
            callId: { type: 'string' },
            validityInSeconds: { type: 'number' }
          },
          required: ['callId']
        } as const,
        response: {
          200: {
            type: 'object',
            properties: {
              token: { type: 'string' }
            }
          } as const,
          500: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' }
            }
          } as const
        }
      },
      handler: async (req, reply) => {
        const { callId, validityInSeconds = 3600 * 5 } = req.body;
        try {
          const token = await StreamService.generateCallToken(
            req.authorizedUserId,
            validityInSeconds,
            callId,
            entityManager
          );
          reply.status(200).send({ token });
        } catch (err: any) {
          reply.status(500).send({
            error: "Error generating call token",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/stream/create-live-stream-channel",
      schema: createLiveStreamChannelSchema(),
      handler: async (req, reply) => {
        const { startDate, title } = req.body;
        try {
          const { streamRoom, chatRoom } =
            await StreamService.createLiveStreamChannel(
              startDate,
              req.authorizedUserId.toString(),
              title
            );
          reply.status(201).send({
            streamRoom,
            chatRoom,
          });
        } catch (err: any) {
          reply.status(500).send({
            error: "Error creating live stream channel",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/stream/create-chat-room",
      schema: createChatRoomSchema(),
      handler: async (req, reply) => {
        const { userIds, roomName } = req.body;
        try {
          const chatRoom = await StreamService.createChatRoom(
            userIds,
            roomName,
            entityManager
          );
          reply.status(201).send({
            chatRoom,
          });
        } catch (err: any) {
          reply.status(500).send({
            error: "Error creating chat room",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/stream/user/:userId",
      schema: {
        params: {
          type: 'object',
          properties: {
            userId: { type: 'string' }
          },
          required: ['userId']
        } as const,
        response: {
          200: {
            type: 'object',
            properties: {
              user: { type: 'object' }
            }
          } as const,
          500: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' }
            }
          } as const
        }
      },
      handler: async (req, reply) => {
        const { userId } = req.params;
        try {
          const user = await StreamService.getUserInfo(userId);
          reply.status(200).send({ user });
        } catch (err: any) {
          reply.status(500).send({
            error: "Error getting user info",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "DELETE",
      url: "/stream/users",
      schema: {
        body: {
          type: 'object',
          properties: {
            userIds: { 
              type: 'array',
              items: { type: 'string' }
            }
          },
          required: ['userIds']
        } as const,
        response: {
          200: {
            type: 'object',
            properties: {
              message: { type: 'string' }
            }
          } as const,
          500: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' }
            }
          } as const
        }
      },
      handler: async (req, reply) => {
        const { userIds } = req.body;
        try {
          const result = await StreamService.deleteUser(userIds);
          reply.status(200).send(result);
        } catch (err: any) {
          reply.status(500).send({
            error: "Error deleting users",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/stream/users/restore",
      schema: {
        body: {
          type: 'object',
          properties: {
            userIds: { 
              type: 'array',
              items: { type: 'string' }
            }
          },
          required: ['userIds']
        } as const,
        response: {
          200: {
            type: 'object',
            properties: {
              message: { type: 'string' }
            }
          } as const,
          500: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' }
            }
          } as const
        }
      },
      handler: async (req, reply) => {
        const { userIds } = req.body;
        try {
          const result = await StreamService.restoreUser(userIds);
          reply.status(200).send(result);
        } catch (err: any) {
          reply.status(500).send({
            error: "Error restoring users",
            message: err.message,
          });
        }
      },
    });
  };
}

export default registerStreamController;