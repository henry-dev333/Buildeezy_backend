import { jsonApi } from '../../utility/fastify-json-api-schema';

export function getWalletSummarySchema() {
  return {
    summary: 'Get wallet summary',
    description: 'Returns the wallet summary for the authenticated user',
    tags: ['wallet'],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'object',
            properties: {
              receipts: { type: 'string' },
              payouts: { type: 'string' },
              balance: { type: 'string' },
            },
            required: ['receipts', 'payouts', 'balance'],
          },
        },
        required: ['data'],
      } as const),
    },
  };
}

export function getWalletTransactionsSchema() {
  return {
    summary: 'Get wallet transaction history',
    description: 'Returns the wallet transaction history for the authenticated user',
    tags: ['wallet'],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                referenceId: { type: 'string' },
                referenceType: { type: 'string' },
                amount: { type: 'string' },
                paymentReferenceNumber: { type: ['string', 'null'] },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
              required: ['id', 'referenceId', 'referenceType', 'amount', 'createdAt', 'updatedAt'],
            },
          },
        },
        required: ['data'],
      } as const),
    },
  };
}

export function getMilestoneTransactionsSchema() {
  return {
    summary: 'Get milestone transaction history',
    description: 'Returns the milestone transaction history for the authenticated user',
    tags: ['wallet'],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                date: { type: 'string' },
                project: { type: 'string' },
                quote: { type: 'string' },
                hired: { type: 'string' },
                walletCredit: { type: 'string' },
              },
              required: ['date', 'project', 'quote', 'hired', 'walletCredit'],
            },
          },
        },
        required: ['data'],
      } as const),
    },
  };
}
