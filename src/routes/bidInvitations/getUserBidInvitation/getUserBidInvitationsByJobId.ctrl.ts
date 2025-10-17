import type { EntityManager } from "typeorm";
import { FastifyInstance } from "fastify";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { BID_INVITATION_STATUS } from "../../../database/entity/BidInvitation";
import { findBidInvitationsByJobId } from "../../../domain/bidInvitation/findBidInvitation";
import { findUserCreatedJob } from "../../../domain/job/getJob";

export { registerUserBidInvitationsByJobIdController };

function registerUserBidInvitationsByJobIdController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/users/bid-invitations/:jobId",
      schema: createGetUserInvitationsSchema(),
      handler: async (req, reply) => {
        try {
          const { jobId } = req.params;
          const currentUserId = req.authorizedUserId;

          // 1. Validate job exists and its created by login user
          const job = await findUserCreatedJob({ entityManager })({
            jobId,
            userId: currentUserId,
          });

          if (!job) {
            return reply.status(404).send(errorMessage("Job not found"));
          }

          // 1. Get all bid invitations for user
          const invitations = await findBidInvitationsByJobId({
            entityManager,
          })({
            jobId,
          });

          // 2. Format response with job details
          const formattedInvitations = invitations.map((invitation) => ({
            id: invitation.id,
            jobId: invitation.jobId,
            jobTitle: invitation.job?.title || "",
            status: invitation.status,
            title: invitation.title,
            comments: invitation.comments,
            budget: invitation.budget,
            startDate: invitation?.startDate?.toISOString(),
            createdAt: invitation.createdAt.toISOString(),
          }));

          // 3. Return formatted invitation list
          return reply.status(200).send({
            success: true,
            data: formattedInvitations,
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
          return reply.status(400).send(errorMessage(`Something went wrong`));
        }
      },
    });
  };
}

function createGetUserInvitationsSchema() {
  return {
    summary: "Get Client's bid invitations by Job Id",
    description: "Retrieve all bid invitations for a specific Job",
    tags: ["bid-invitations"],
    produces: ["application/json"],

    params: jsonApi.object({
      properties: {
        jobId: { type: "string", format: "uuid" },
      },
      required: ["jobId"],
    } as const),

    response: {
      200: {
        description: "List of bid invitations",
        ...jsonApi.object({
          properties: {
            success: { type: "boolean" },
            data: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", format: "uuid" },
                  jobId: { type: "string", format: "uuid" },
                  jobTitle: { type: "string" },
                  title: { type: "string" },
                  comments: { type: "string" },
                  budget: { type: "string" },
                  startDate: { type: "string" },
                  status: {
                    type: "string",
                    enum: Object.values(BID_INVITATION_STATUS),
                  },
                  createdAt: { type: "string", format: "date-time" },
                },
                required: ["id", "jobId", "jobTitle", "status", "createdAt"],
              },
            },
          },
          required: ["success", "data"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
      403: jsonApi.errorResponceWithDynamiceMessage(),
      404: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  };
}

function errorMessage(message: string) {
  return {
    errors: [
      {
        title: message,
        detail: message,
        code: "invalid_request",
      },
    ],
  };
}
