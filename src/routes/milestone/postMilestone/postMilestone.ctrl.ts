import type { EntityManager } from "typeorm";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";
import { findCreatedJobWithState } from "../../../domain/job/getJob";
import { createMilestone } from "../../../domain/milestone/postMilestone";
import {
  FirebaseMessaging,
  sendNotification,
} from "../../../domain/Notification/sendNotification";
import { updateDocumentJob } from "../../../domain/upload/fileUpload";
import { findUser } from "../../../domain/user/findUser";
import { AppFastifyInstance, ref } from "../../../openapi";
import { sendWhatsAppAlert } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { buildMilestoneResource } from "../../resources/milestone";

export { registerCreateMilestoneController };

function registerCreateMilestoneController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "POST",
      url: "/milestone/:jobId",
      schema: createJobSchema(),
      handler: async (req, reply) => {
        const { type: _type, ...payload } = req.body.data;
        const { documents } = payload as any
        const { jobId } = req.params;
        const user = await findUser({ entityManager })(req.authorizedUserId);

        const job = await findCreatedJobWithState({ entityManager })({
          jobId,
          state: ["filled"],
        }).getOne();

        if (!job) {
          return reply.status(404).send({
            errors: [
              {
                detail: "Job not found",
                title: "Job not found",
              },
            ],
          });
        }

        if (job.authorId !== user.id) {
          return reply.status(401).send({
            errors: [
              {
                title: "You are not authorise to perform this action",
                detail: "You are not authorise to perform this action",
              },
            ],
          });
        }

        const milestone = await createMilestone({ entityManager })({
          jobId: job.id,
          payload,
        });

        // update documents table
        if(documents && Array.isArray(documents) && documents.length) {
          await updateDocumentJob(entityManager, jobId, documents)
        }

        // send notification to contractor
        await sendNotification({ entityManager, firebaseMessaging })({
          type: NOTIFICATION_TYPE.MILESTONE_CREATED,
          actorId: req.authorizedUserId,
          recipientId: payload.contractorId,
          jobId,
          milestoneId: milestone.id,
        });

        // send whatsapp notification to contractor
        const contractor = await findUser({ entityManager })(payload.contractorId);
        
        await sendWhatsAppAlert(
          {
            phoneNumber: contractor.phoneNumber,
            template: "CREATE_MILESTONE",
            receiverName: `${contractor.firstName} ${contractor.lastName || ""}`.trim(), // receiver_name
            appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/my-contracts/view/${jobId}` // app_link
          }
        )

        return reply.status(200).send({
          data: {
            ...buildMilestoneResource(milestone),
          },
        });
      },
    });
  };
}

function createJobSchema() {
  return {
    summary: "Create Milestone",
    description: "Create Milestone ",
    tags: ["milestone"],
    consumes: ["application/json"],
    produces: ["application/json"],

    params: jsonApi.object({
      properties: {
        jobId: { type: "string" },
      },
      required: ["jobId"],
    } as const),

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type("create_milestone"),
            title: { type: "string" },
            description: { type: "string" },
            amount: { type: "string" },
            serviceFees: { type: "string" },
            currency: { type: "string" },
            dueDate: { type: "string" },
            contractorId: { type: "number" },
            documents: {
              oneOf: [
                { type: "array", items: { type: "string" } },
                { type: "null" },
              ],
            },
            documentId: {
              type: "array", 
              items: { type: "number" } ,
            }
          },
          required: ["type", "title", "contractorId"],
        }),
      },
      required: ["data"],
    }),

    response: {
      200: {
        description: "Milestone created successfully",
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref("Milestone")],
            },
          },
          required: ["data"],
        } as const),
      },
      404: jsonApi.errorResponse("Job not found"),
      400: jsonApi.errorResponceWithDynamiceMessage(),
      401: jsonApi.errorResponse(
        "You are not authorise to perform this action"
      ),
    } as const,
  };
}
function errorMessage(message: string) {
  return {
    errors: [
      {
        title: message,
        detail: message,
      },
    ],
  };
}
