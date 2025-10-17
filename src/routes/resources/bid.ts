import { Bid } from '../../database/entity/Bids'
import { Job } from '../../database/entity/Job'
import { AppSchemaValue } from '../../openapi'
import { jsonApi } from '../../utility/fastify-json-api-schema'
import { buildJobResource, jobResourceSchema } from './job'
import { buildDocumentsResource } from './pastClients'
import { buildJobUserResource } from './UserResource'
export {
  CommonBidSchema,
  buildBidResource,
  commonBidSchema,
  buildBidWithJobResource,
}

type CommonBidSchema = AppSchemaValue<ReturnType<typeof commonBidSchema>>
type BidWithJobSchema = AppSchemaValue<ReturnType<typeof BidWithJobSchema>>

function commonBidSchema() {
  return jsonApi.object({
    properties: {
      type: jsonApi.type('bid'),
      id: { type: 'string' },
      documents: {
        oneOf: [{ type: 'array', items: { type: 'string' } }, { type: 'null' }],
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
      createdAt: { type: 'string', format: 'date-time', nullable: true },
      updatedAt: { type: 'string', format: 'date-time', nullable: true },
    },
    required: ['type', 'author'],
  } as const)
}

function BidWithJobSchema() {
  const JobSchema = jobResourceSchema()
  return jsonApi.object({
    properties: {
      type: jsonApi.type('bid'),
      id: { type: 'string' },
      documents: {
        oneOf: [{ type: 'array', items: { type: 'string' } }, { type: 'null' }],
      },
      state: { type: 'string' },
      amount: { type: 'string' },
      description: { type: 'string' },
      job: { type: 'object', properties: JobSchema.properties },
      author: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          avatar: { type: 'string' },
        },
      },
      createdAt: { type: 'string', format: 'date-time', nullable: true },
      updatedAt: { type: 'string', format: 'date-time', nullable: true },
    },
    required: ['type', 'author'],
  } as const)
}

function buildBidResource(bid: Bid, masked: boolean): CommonBidSchema {
  const { id, createdAt, updatedAt, documents, author, ...restPayload } = bid
  return {
    type: 'bid',
    id,
    author: buildJobUserResource(author, masked),
    documents:
      documents && documents.length ? buildDocumentsResource(documents) : null,
    ...restPayload,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

function buildBidWithJobResource(bid: Bid, masked: boolean): BidWithJobSchema {
  const { id, createdAt, updatedAt, documents, author, ...restPayload } = bid
  return {
    type: 'bid',
    id,
    author: buildJobUserResource(author, masked),
    documents:
      documents && documents.length ? buildDocumentsResource(documents) : null,
    ...restPayload,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    job: buildJobResource(bid.job, masked),
  }
}
