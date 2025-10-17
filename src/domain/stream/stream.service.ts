import { StreamClient } from "@stream-io/node-sdk";
import { StreamChat } from "stream-chat";
import { randomBytes, randomUUID } from "node:crypto";
import { EntityManager, In } from "typeorm";
import { User } from "../../database/entity/User";
import { config } from "../token/key";

const client = new StreamClient(config.streamApiKey, config.streamApiSecret, { timeout: 10000 });
const clientChat = new StreamChat(config.streamApiKey, config.streamApiSecret, { timeout: 10000 });

class StreamService {
  static async generateToken(
    userId: number,
    validityInSeconds: number,
    entityManager: EntityManager
  ) {
    try {
      await this.upsertUser(userId, entityManager);
      return client.generateUserToken({
        user_id: userId.toString(),
        validity_in_seconds: validityInSeconds,
      });
    } catch (error) {
      console.error("Error generating token:", error);
      throw new Error("Error generating token: " + error.message);
    }
  }

  static async generateCallToken(
    userId: number,
    validityInSeconds: number,
    callId: string,
    entityManager: EntityManager
  ) {
    try {
      await this.upsertUser(userId, entityManager);
      const token = client.generateCallToken({
        user_id: userId.toString(),
        call_cids: [callId],
        validity_in_seconds: validityInSeconds,
      });
      return token; // ✅ Fixed: Added missing return statement
    } catch (error) {
      console.error("Error generating call token:", error);
      throw new Error("Error generating call token: " + error.message);
    }
  }

  static async upsertUser(userId: number, entityManager: EntityManager) {
    try {
      const existingUser = await entityManager.findOne(User, {
        where: { id: userId },
      });

      if (!existingUser) {
        throw new Error(`User with ID ${userId} not found`);
      }

      const streamUser = {
        id: userId.toString(),
        role: 'user',
        name: `${existingUser.firstName} ${existingUser.lastName}`,
        image: existingUser.avatar,
      };

      // ✅ Upsert user in both Stream Video and Stream Chat
      const videoUser = await client.upsertUsers([streamUser]);
      await clientChat.upsertUser(streamUser);

      return videoUser;
    } catch (err) {
      console.error("Error upserting user:", err);
      throw new Error("Error upserting user: " + err.message);
    }
  }

  static async deleteUser(userIds: string[]) {
    try {
      // Delete from both Stream Video and Stream Chat
      await client.deleteUsers({ user_ids: userIds });
      await clientChat.deleteUsers(userIds, { user: "hard" });
      return { message: "Users deleted successfully" };
    } catch (err) {
      console.error("Error deleting users:", err);
      throw new Error("Error deleting users: " + err.message);
    }
  }

  static async restoreUser(userIds: string[]) {
    try {
      await client.restoreUsers({ user_ids: userIds });
      // Note: Stream Chat doesn't have a direct restore method
      return { message: "Users restored successfully" };
    } catch (err) {
      console.error("Error restoring users:", err);
      throw new Error("Error restoring users: " + err.message);
    }
  }

  static async createLiveStreamChannel(
    startDate: Date,
    creatorId: string,
    title: string
  ) {
    try {
      const channel_cid = `livestream_${randomBytes(16).toString("hex")}`;

      // Create Stream Video call
      const call = client.video.call("livestream", channel_cid);
      const streamRoom = await call.create({
        data: {
          created_by_id: creatorId,
          starts_at: new Date(startDate),
          custom: {
            title: title,
            type: "livestream",
            status: "scheduled",
          },
          members: [
            {
              user_id: creatorId,
              role: "host",
            },
          ],
        },
      });

      // Create Stream Chat channel
      const chatRoom = clientChat.channel("livestream", channel_cid, {
        name: title,
        created_by_id: creatorId,
        members: [creatorId],
        // Add custom data for livestream
        custom: {
          title: title,
          type: "livestream",
          status: "scheduled",
        },
      });

      await chatRoom.create();

      return {
        streamRoom,
        chatRoom: chatRoom.data,
        channel_cid,
      };
    } catch (err) {
      console.error("Error creating live stream channel:", err);
      throw new Error("Error creating live stream channel: " + err.message);
    }
  }

  static async createChatRoom(
    userIds: string[],
    roomName: string,
    entityManager: EntityManager
  ) {
    try {
      // Upsert all users in Stream
      for (const userId of userIds) {
        await this.upsertUser(parseInt(userId), entityManager);
      }

      const roomId = randomUUID().replace(/-/g, "");

      const chatRoom = clientChat.channel("messaging", roomId, {
        name: roomName,
        members: userIds,
        created_by_id: userIds[0], // First user as creator
      });

      const createdRoom = await chatRoom.create();

      return {
        ...createdRoom,
        cid: chatRoom.cid,
        id: roomId,
      };
    } catch (err) {
      console.error("Error creating chat room:", err);
      throw new Error("Error creating chat room: " + err.message);
    }
  }

  // ✅ New method: Generate token for both video and chat
  static async generateStreamToken(
    userId: number,
    validityInSeconds: number,
    entityManager: EntityManager
  ) {
    try {
      await this.upsertUser(userId, entityManager);

      // Generate token that works for both video and chat
      const token = clientChat.createToken(userId.toString());

      return token;
    } catch (error) {
      console.error("Error generating stream token:", error);
      throw new Error("Error generating stream token: " + error.message);
    }
  }

  // ✅ New method: Get user info
  static async getUserInfo(userId: string) {
    try {
      const users = await clientChat.queryUsers({ id: userId });
      return users.users[0] || null;
    } catch (error) {
      console.error("Error getting user info:", error);
      throw new Error("Error getting user info: " + error.message);
    }
  }
}

export default StreamService;
