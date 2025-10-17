import { Milestone } from '../../database/entity/Milestone'
import { PaymentAndDispute } from '../../database/entity/PaymentAndDispute'
import { AppSchemaValue } from '../../openapi'
import { jsonApi } from '../../utility/fastify-json-api-schema'
import { buildDocumentsResource } from './pastClients'
export { MilestoneSchema, milestoneSchema, buildMilestoneResource }

type MilestoneSchema = AppSchemaValue<ReturnType<typeof milestoneSchema>>

function milestoneSchema() {
  return jsonApi.object({
    properties: {
      type: jsonApi.type('milestone'),
      id: { type: 'string' },
      jobId: { type: 'string' },
      documents: {
        oneOf: [{ type: 'array', items: { type: 'string' } }, { type: 'null' }],
      },
      state: { type: 'string' },
      amount: { type: 'string' },
      title: { type: 'string' },
      contractorId : {type : 'number'},
      description: { type: 'string' },
      dueDate: { type: 'string', format: 'date', nullable: true },
      createdAt: { type: 'string', format: 'date-time', nullable: true },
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
          rectificationProcedureAgreed: { type: 'string', nullable: true },
          anyUnmovableDeadlines: { type: 'string', nullable: true },
          statement: { type: 'string', nullable: true },
          milestoneId: { type: 'string', nullable: true },
          documents: {
            oneOf: [
              { type: 'array', items: { type: 'string' } },
              { type: 'null' },
            ],
          },
          createAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
    },
    required: ['type', 'title'],
  } as const)
}

function buildMilestoneResource(milestone: Milestone): MilestoneSchema {
  const {
    id,
    documents,
    dueDate,
    amount,
    title,
    description,
    contractorId,
    paymentAndDispute,
    createdAt,
    state,
  } = milestone

  return {
    type: 'milestone',
    id,
    amount,
    title,
    contractorId,
    description,
    documents:
      documents && documents.length ? buildDocumentsResource(documents) : null,
    paymentAndDispute: paymentAndDispute
      ? buildPayAndDisputeResource(paymentAndDispute)
      : null,
    dueDate: dueDate ? new Date(dueDate).toISOString() : null,
    state,
    createdAt: createdAt.toISOString(),
  }
}

function buildPayAndDisputeResource(payAndDispute: PaymentAndDispute): {
  type: 'paymentAndDispute'
  id?: string | null
  state?: string | null
  amount?: string | null
  hasDeliveredReportsAndCertifications?: string | null
  satisfiedWithMilestone?: string | null
  fullPaymentReleased?: string | null
  sourceOfQuery?: string | null
  resolutionOptions?: string | null
  optionsDiscussed?: string | null
  compromiseAreas?: string | null
  nonCompromisableItems?: string | null
  rectificationProcedureAgreed?: string | null
  anyUnmovableDeadlines?: string | null
  statement?: string | null
  milestoneId?: string | null
  documents?: string[] | null
  createdAt?: string | null
} {
  const { createdAt, updatedAt, documents, ...restPayload } = payAndDispute

  return {
    type: 'paymentAndDispute',
    documents:
      documents && documents.length ? buildDocumentsResource(documents) : null,
    createdAt: createdAt.toISOString(),
    ...restPayload,
  }
}
