import { Job, STATE } from '../../database/entity/Job'
import { AppSchemaValue } from '../../openapi'
import { jsonApi } from '../../utility/fastify-json-api-schema'
import { buildBidResource } from './bid'
import { buildMilestoneResource } from './milestone'
import { buildDocumentsResource } from './pastClients'
import { buildJobUserResource } from './UserResource'
export { jobResourceSchema, buildJobResource, buildJobWithBidsResource }

type JobResource = AppSchemaValue<ReturnType<typeof jobResourceSchema>>
type JobWithBidsResource = AppSchemaValue<
  ReturnType<typeof jobResourceWithBidsSchema>
>
function jobResourceSchema() {
  return jsonApi.object({
    properties: {
      type: jsonApi.type('job'),
      id: { type: 'string' },
      state: {
        type: 'string',
      },
      title: { type: 'string', nullable: true },
      address: { type: 'string', nullable: true },
      country: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          isoCode: { type: 'string' },
          flag: { type: 'string' },
          phoneCode: { type: 'string' },
          currency: { type: 'string' },
          latitude: { type: 'string' },
          longitude: { type: 'string' },
          timezones: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                zoneName: { type: 'string' },
                gmtOffset: { type: 'integer' },
                gmtOffsetName: { type: 'string' },
                abbreviation: { type: 'string' },
                tzName: { type: 'string' },
              },
            },
          },
        },
      },
      city: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          countryCode: { type: 'string' },
          stateCode: { type: 'string' },
          latitude: { type: 'string' },
          longitude: { type: 'string' },
        },
      },
      noOfBids: { type: 'number' },
      startTimePreference: { type: 'string', nullable: true },
      jobsToBeDone: { type: 'string', nullable: true },
      otherJobsToBeDone: { type: 'string', nullable: true },
      specifyDetails: {
        oneOf: [{ type: 'array', items: { type: 'string' } }, { type: 'null' }],
      },
      documents: {
        oneOf: [{ type: 'array', items: { type: 'string' } }, { type: 'null' }],
      },
      comments: { type: 'string', nullable: true },
      newConstruction: { type: 'string', nullable: true },
      roofPainting: { type: 'string', nullable: true },
      otherSpecifyDetails: { type: 'string', nullable: true },
      roomsAffected: { type: 'string', nullable: true },
      units: { type: 'string', nullable: true },
      areaSize: { type: 'string', nullable: true },
      areaLocation: { type: 'string', nullable: true },
      estimatedItems: { type: 'string', nullable: true },
      author: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          avatar: { type: 'string' },
        },
      },
      contractor: {  // remove later
        type: 'object',
        properties: {
          id: { type: 'number' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          avatar: { type: 'string' },
        },
      },
      jobContractors: {
        oneOf:[
          {
            type: 'array',
            items: jsonApi.object({
              properties: {
                id: { type: 'number' , description: 'job_contractors id' },
                paymentAndDispute: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    firstName: { type: 'string' },
                    lastName: { type: 'string' },
                    avatar: { type: 'string' },
                  },
                },
              },
            } as const),
          },
          { type: 'null' }
        ]
      },
      milestones: {
        oneOf: [
          {
            type: 'array',
            items: jsonApi.object({
              properties: {
                type: jsonApi.type('milestone'),
                id: { type: 'string' },
                jobId: { type: 'string' },
                contractorId: { type: 'number' },
                documents: {
                  oneOf: [
                    { type: 'array', items: { type: 'string' } },
                    { type: 'null' },
                  ],
                },
                state: { type: 'string' },
                amount: { type: 'string' },
                title: { type: 'string' },
                description: { type: 'string' },
                dueDate: {
                  type: 'string',
                  format: 'date-time',
                  nullable: true,
                },
                createdAt: {
                  type: 'string',
                  format: 'date-time',
                  nullable: true,
                },
                paymentAndDispute: {
                  type: 'object',
                  properties: {
                    type: jsonApi.type('paymentAndDispute'),
                    id: { type: 'string', nullable: true },
                    state: { type: 'string', nullable: true },
                    hasDeliveredReportsAndCertifications: {
                      type: 'string',
                      nullable: true,
                    },
                    satisfiedWithMilestone: { type: 'string', nullable: true },
                    fullPaymentReleased: { type: 'string', nullable: true },
                    amount: { type: 'string', nullable: true },
                    sourceOfQuery: { type: 'string', nullable: true },
                    resolutionOptions: { type: 'string', nullable: true },
                    optionsDiscussed: { type: 'string', nullable: true },
                    compromiseAreas: { type: 'string', nullable: true },
                    nonCompromisableItems: { type: 'string', nullable: true },
                    rectificationProcedureAgreed: {
                      type: 'string',
                      nullable: true,
                    },
                    anyUnmovableDeadlines: { type: 'string', nullable: true },
                    statement: { type: 'string', nullable: true },
                    milestoneId: { type: 'string', nullable: true },
                    documents: {
                      oneOf: [
                        { type: 'array', items: { type: 'string' } },
                        { type: 'null' },
                      ],
                    },
                    createAt: {
                      type: 'string',
                      format: 'date-time',
                      nullable: true,
                    },
                  },
                },
              },
              required: ['type'],
            } as const),
          },
          { type: 'null' },
        ],
      },
      createdAt: { type: 'string', format: 'date-time', nullable: true },
      updatedAt: { type: 'string', format: 'date-time', nullable: true },
      fileDocuments: {
        oneOf:[
          {
            type: 'array',
            items: jsonApi.object({
              properties: {
                id: { type: 'number'},
                key: { type: 'string'},
                url: { type: 'string'},
                fileType: { type: 'string'},
                fileSize: { type: 'string'},
                authorId: { type: 'number'},
                createdAt: { type: 'string'},
                jobId: { type: 'string'},
                fileName: { type: 'string'},
              },
            } as const),
          },
          { type: 'null' }
        ]
      }
    },
    required: ['type', 'author'],
  } as const)
}

function jobResourceWithBidsSchema() {
  const jobResourcesSchema = jobResourceSchema()
  return jsonApi.object({
    properties: {
      ...jobResourcesSchema.properties,
      bids: {
        oneOf: [
          {
            type: 'array',
            items: jsonApi.object({
              properties: {
                type: jsonApi.type('bid'),
                id: { type: 'string' },
                documents: {
                  oneOf: [
                    { type: 'array', items: { type: 'string' } },
                    { type: 'null' },
                  ],
                },
                state: { type: 'string' },
                amount: { type: 'string' },
                description: { type: 'string' },
                author: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    firstName: { type: 'string' },
                    lastName: { type: 'string' },
                    avatar: { type: 'string' },
                  },
                },
                createdAt: {
                  type: 'string',
                  format: 'date-time',
                  nullable: true,
                },
                updatedAt: {
                  type: 'string',
                  format: 'date-time',
                  nullable: true,
                },
              },
              required: ['type', 'author'],
            } as const),
          },
          { type: 'null' },
        ],
      },
      milestones: {
        oneOf: [
          {
            type: 'array',
            items: jsonApi.object({
              properties: {
                type: jsonApi.type('milestone'),
                id: { type: 'string' },
                jobId: { type: 'string' },
                contractorId: { type: 'number' },
                documents: {
                  oneOf: [
                    { type: 'array', items: { type: 'string' } },
                    { type: 'null' },
                  ],
                },
                state: { type: 'string' },
                amount: { type: 'string' },
                title: { type: 'string' },
                description: { type: 'string' },
                dueDate: {
                  type: 'string',
                  format: 'date-time',
                  nullable: true,
                },
                createdAt: {
                  type: 'string',
                  format: 'date-time',
                  nullable: true,
                },
                paymentAndDispute: {
                  type: 'object',
                  properties: {
                    type: jsonApi.type('paymentAndDispute'),
                    id: { type: 'string', nullable: true },
                    state: { type: 'string', nullable: true },
                    hasDeliveredReportsAndCertifications: {
                      type: 'string',
                      nullable: true,
                    },
                    satisfiedWithMilestone: { type: 'string', nullable: true },
                    fullPaymentReleased: { type: 'string', nullable: true },
                    amount: { type: 'string', nullable: true },
                    sourceOfQuery: { type: 'string', nullable: true },
                    resolutionOptions: { type: 'string', nullable: true },
                    optionsDiscussed: { type: 'string', nullable: true },
                    compromiseAreas: { type: 'string', nullable: true },
                    nonCompromisableItems: { type: 'string', nullable: true },
                    rectificationProcedureAgreed: {
                      type: 'string',
                      nullable: true,
                    },
                    anyUnmovableDeadlines: { type: 'string', nullable: true },
                    statement: { type: 'string', nullable: true },
                    milestoneId: { type: 'string', nullable: true },
                    documents: {
                      oneOf: [
                        { type: 'array', items: { type: 'string' } },
                        { type: 'null' },
                      ],
                    },
                    createAt: {
                      type: 'string',
                      format: 'date-time',
                      nullable: true,
                    },
                  },
                },
              },
              required: ['type'],
            } as const),
          },
          { type: 'null' },
        ],
      },
    },
    required: ['type', 'author'],
  } as const)
}

function buildJobResource(job: Job, masked: boolean): JobResource {
  const {
    id,
    createdAt,
    updatedAt,
    documents,
    author,
    state,
    milestones,
    document,
    ...restPayload
  } = job

  return {
    type: 'job',
    id,
    state,
    author: buildJobUserResource(author, masked),
    noOfBids: job.bids && job.bids.length ? job.bids.length : 0,
    documents:
      documents && documents.length ? buildDocumentsResource(documents) : null,
    milestones:
      milestones && milestones.length && !masked
        ? milestones.map((milestone) => ({
            ...buildMilestoneResource(milestone),
          }))
        : null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    fileDocuments: document as unknown as JobWithBidsResource["fileDocuments"],
    ...restPayload,
  }
}

function buildJobWithBidsResource(
  job: Job,
  masked: boolean
): JobWithBidsResource {
  const {
    id,
    createdAt,
    updatedAt,
    documents,
    author,
    contractor,
    bids,
    milestones,
    document,
    ...restPayload
  } = job
  return {
    type: 'job',
    id,
    author: buildJobUserResource(author, masked),
    contractor: contractor ? buildJobUserResource(contractor, masked) : null,
    documents:
      documents && documents.length ? buildDocumentsResource(documents) : null,
    bids:
      bids && bids.length
        ? bids.map((bid) => ({
            ...buildBidResource(bid, false),
          }))
        : null,
    milestones:
      milestones && milestones.length && !masked
        ? milestones.map((milestone) => ({
            ...buildMilestoneResource(milestone),
          }))
        : null,
    noOfBids: bids && bids.length ? bids.length : 0,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    fileDocuments: document as unknown as JobWithBidsResource["fileDocuments"],
    ...restPayload,
  }
}
