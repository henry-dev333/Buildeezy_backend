import { jsonApi } from "../../utility/fastify-json-api-schema";
import { jobResourceSchema } from "./job";
export { bidInvitationSchema };

function bidInvitationSchema() {
  const JobSchema = jobResourceSchema();
  return jsonApi.object({
    properties: {
      type: jsonApi.type("bid-invitation"),
      id: { type: "string", format: "uuid" },
      jobId: { type: "string", format: "uuid" },
      invitedUserId: { type: "number" },
      status: {
        type: "string",
        enum: ["pending", "accepted", "rejected"],
      },
      expiresAt: {
        type: "string",
        format: "date-time",
      },
      job: { type: "object", properties: JobSchema.properties },
      invitedUser: {
        type: "object",
        properties: {
          id: { type: "number" },
          firstName: { type: "string" },
          lastName: { type: "string" },
          avatar: { type: "string" },
        },
        required: ["id"],
      },
      createdAt: {
        type: "string",
        format: "date-time",
        nullable: true,
      },
      updatedAt: {
        type: "string",
        format: "date-time",
        nullable: true,
      },
    },
    required: [
      "type",
      "jobId",
      "invitedUserId",
      "status",
      "expiresAt",
      "createdAt",
    ],
  } as const);
}
