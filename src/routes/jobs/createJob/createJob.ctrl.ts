import type { EntityManager } from "typeorm";
import { STATE } from "../../../database/entity/Job";
import { createJob } from "../../../domain/job/createJob";
import { findOneOrFailCreatedJob } from "../../../domain/job/getJob";
import { findUser } from "../../../domain/user/findUser";
import { sendWhatsappAlertWhenAJobPosted } from "../../../domain/whatsapp/sendWhatsappAlertWhenAJobPosted";
import { AppFastifyInstance, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { buildJobResource } from "../../resources/job";

export { registerCreateJobController };

function registerCreateJobController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/user/job",
      schema: createJobSchema(),
      handler: async (req, reply) => {
        const { type: _type, ...payload } = req.body.data;
        const user = await findUser({ entityManager })(req.authorizedUserId);
        const job = await createJob({ entityManager })({
          userId: user.id,
          payload,
        });
        const createdJob = await findOneOrFailCreatedJob({ entityManager })({
          userId: user.id,
          jobId: job.id,
        });

        console.log("sendWhatsappAlertWhenAJobPosted");
        await sendWhatsappAlertWhenAJobPosted({ entityManager })(createdJob);
        
        return reply.status(201).send({
          data: {
            ...buildJobResource(createdJob, false),
          },
        });
      },
    });
  };
}

function createJobSchema() {
  return {
    summary: "Create a new job",
    description: "Create a new job with the provided details",
    tags: ["jobs"],
    consumes: ["application/json"],
    produces: ["application/json"],

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type("create_job"),
            state: {
              type: "string",
              enum: Object.values(STATE),
              default: STATE.ACTIVE,
            },
            title: {
              type: "string",
              nullable: true,
              description: "What job do you want done?",
            },
            address: { type: "string", nullable: true },
            budget: { type: "string" },
            currency: { type: "string" },
            pinned: { type: "boolean", default: false },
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
            documentId: {
              type: "string"
            },
            description: {
              type: "string"
            }
          },
          required: ["type"],
        }),
      },
      required: ["data"],
    }),

    response: {
      201: {
        description: "Job created successfully",
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref("Job")],
            },
          },
          required: ["data"],
        } as const),
      },
      400: jsonApi.validationErrorResponse(),
    } as const,
  };
}
