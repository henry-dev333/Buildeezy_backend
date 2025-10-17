import type { EntityManager } from "typeorm";
import { AppFastifyInstance, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { buildJobWithBidsResource } from "../../resources/job";
import { findUserCreatedJob } from "../../../domain/job/getJob";
import { updateJob } from "../../../domain/job/updateJob";
import { STATE } from "../../../database/entity/Job";
import { PastClients } from "../../../database/entity/PastClients";
import {
  FirebaseMessaging,
  sendNotification,
} from "../../../domain/Notification/sendNotification";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";
import { findJobsBid } from "../../../domain/bid/findBid";
import { findJobContractorsByJobId } from "../../../domain/jobContractors/getJobContractors";

export { registerUpdateJobController };

function registerUpdateJobController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "PUT",
      url: "/user/job/:jobId",
      schema: updateJobSchema(),
      handler: async (req, reply) => {
        const { jobId } = req.params;
        const { type: _type, ...payload } = req.body.data;
        const job = await findUserCreatedJob({ entityManager })({
          userId: req.authorizedUserId,
          jobId,
        });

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

        if (payload.state === STATE.COMPLETED && job.contractorId) {
          // await entityManager.save(PastClients, {
          //   jobId,
          //   userId: job.contractorId,
          // })

          const jobContractors = await findJobContractorsByJobId({
            entityManager,
          })({ jobId });

          for (const jc of jobContractors) {
            if (jc.contractor?.id) {
              await sendNotification({ entityManager, firebaseMessaging })({
                type: NOTIFICATION_TYPE.JOB_COMPLETED,
                actorId: job.authorId,
                recipientId: jc.contractor.id,
                jobId: job.id,
                title: job.title,
              });
            }
          }
        }
        const updatedJob = await updateJob({ entityManager })({
          userId: req.authorizedUserId,
          jobId,
          payload,
        });

        const bids = await findJobsBid({ entityManager })({
          jobId: updatedJob.id,
        });

        if (bids.length && !payload.state) {
          Promise.all(
            bids.map(async (bid) => {
              await sendNotification({ entityManager, firebaseMessaging })({
                type: NOTIFICATION_TYPE.JOB_UPDATED,
                actorId: job.authorId,
                recipientId: bid.authorId,
                jobId: bid.jobId,
                bidId: bid.id,
              });
            })
          );
        }
        return reply.status(200).send({
          data: {
            ...buildJobWithBidsResource(updatedJob, false),
          },
        });
      },
    });
  };
}

function updateJobSchema() {
  return {
    summary: "Update job",
    description: "Update job with the provided details",
    tags: ["jobs"],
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
            type: jsonApi.type("update_job"),
            state: {
              type: "string",
              enum: Object.values(STATE),
              nullable: true,
            },
            title: {
              type: "string",
              nullable: true,
              description: "What job do you want done?",
            },
            address: { type: "string", nullable: true },
            pinned: { type: "boolean" },
            budget: { type: "string" },
            country: {
              type: "object",
              properties: {
                name: { type: "string" },
                isoCode: { type: "string" },
                flag: { type: "string" },
                phoneCode: { type: "string" },
                currency: { type: "string" },
                latitude: { type: "string" },
                longitude: { type: "string" },
                timezones: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      zoneName: { type: "string" },
                      gmtOffset: { type: "integer" },
                      gmtOffsetName: { type: "string" },
                      abbreviation: { type: "string" },
                      tzName: { type: "string" },
                    },
                  },
                },
              },
            },
            city: {
              type: "object",
              properties: {
                name: { type: "string" },
                countryCode: { type: "string" },
                stateCode: { type: "string" },
                latitude: { type: "string" },
                longitude: { type: "string" },
              },
            },
            startTimePreference: {
              type: "string",
              nullable: true,
              description: "When do you want to start?",
            },
            jobsToBeDone: {
              type: "string",
              nullable: true,
              description: "What do you need?",
            },
            otherJobsToBeDone: {
              type: "string",
              nullable: true,
              description: "When selected other in jobsToBeDone",
            },
            specifyDetails: {
              oneOf: [
                {
                  type: "array",
                  items: { type: "string" },
                  description: "Please Specify questions",
                },
                { type: "null" },
              ],
            },
            documents: {
              oneOf: [
                { type: "array", items: { type: "string" } },
                { type: "null" },
              ],
            },
            comments: {
              type: "string",
              nullable: true,
              description: "Other comments",
            },
            newConstruction: {
              type: "string",
              nullable: true,
              description: "new construction?",
            },
            roofPainting: {
              type: "string",
              nullable: true,
              description: "roof painting?",
            },
            otherSpecifyDetails: {
              type: "string",
              nullable: true,
              description:
                "Other specify details when someone select specify details as other",
            },
            roomsAffected: {
              type: "string",
              nullable: true,
              description: "How many rooms are affected?",
            },
            units: {
              type: "string",
              nullable: true,
              description: "How many units in AC?",
            },
            otherUnitsDetails: {
              type: "string",
              nullable: true,
              description: "when selected other in units",
            },
            areaSize: {
              type: "string",
              nullable: true,
              description: "How big is area?",
            },
            areaLocation: {
              type: "string",
              nullable: true,
              description: "Where is it?",
            },
            estimatedItems: {
              type: "string",
              nullable: true,
              description: "Est no. of items",
            },
          },
          required: ["type"],
        }),
      },
      required: ["data"],
    }),

    response: {
      200: {
        description: "Job Updated successfully",
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref("Job")],
            },
          },
          required: ["data"],
        } as const),
      },
      404: jsonApi.errorResponse("Job not found"),
      400: jsonApi.validationErrorResponse(),
    } as const,
  };
}
