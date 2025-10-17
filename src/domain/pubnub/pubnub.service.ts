import PubNub from "pubnub";

export class PubnubService {
  private static pubnub = new PubNub({
    publishKey: process.env.PUBNUB_PUBLISH_KEY!,
    subscribeKey: process.env.PUBNUB_SUBSCRIBE_KEY!,
    secretKey: process.env.PUBNUB_SECRET_KEY!,
    userId: process.env.PUBNUB_USER_ID!,
  });

  static async grantRoom(roomName: string, user1: string, user2: string) {
    try {
      await this.pubnub.grant({
        channels: [roomName],
        authKeys: [user1, user2],
        read: true,
        write: true,
        manage: true,
      });
      return { roomName, members: [user1, user2] };
    } catch (error) {
      console.error("Error creating room:", error);
      console.log(JSON.stringify(error));
      throw new Error("Failed to create room: " + error.message);
    }
  }

  static async getRoom(roomName: string) {
    const res = await this.pubnub.objects.getChannelMembers({
      channel: roomName,
    });

    const members = res.data.map((m) => m.uuid);
    if (members.length === 0) {
      throw new Error("Room not found");
    }

    const membersToken = [];
    for (const member of members) {
      const token = await this.createToken(roomName, member.id);
      membersToken.push({
        uuid: member,
        token: token,
      });
    }

    return {
      roomName,
      members: membersToken,
    };
  }

  static async createToken(roomName: string, userId: string) {
    const token = await this.pubnub.grantToken({
      authorized_uuid: userId,
      ttl: 1440,
      resources: {
        channels: {
          [roomName]: {
            read: true,
            write: true,
          },
        },
      },
    });

    return token;
  }
  static async sendMessageToUsers(admin_id: string, users: any[], messageTemplate: string) {
    const results = [];

    for (const user of users) {
      try {
        const sortedUsers = [admin_id, user.id].sort();
        const channel = `user_${sortedUsers[0]}_${sortedUsers[1]}`;

        const payload = {
          text: messageTemplate,
          timestamp: new Date().toISOString(),
          sender: "Admin",
          senderId: admin_id,
          type: "admin_message",
        };

        const result = await PubnubService.pubnub.publish({
          channel,
          message: payload,
        });

        results.push({
          userId: user.id,
          status: "success",
          timetoken: result.timetoken,
        });
      } catch (err) {
        console.error(`❌ Failed to send message to user ${user.id}:`, err);
        results.push({
          userId: user.id,
          status: "failed",
          error: err.message,
        });
      }
    }

    return results;
  }
}

export default PubnubService;
