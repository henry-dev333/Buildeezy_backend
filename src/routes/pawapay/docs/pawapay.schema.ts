import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function requestDepositSchema() {
  return {
    tags: ["pawapay"],
    description: "Request a deposit from Pawapay.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        depositId: { type: "string" },
        amount: { type: "string" },
        currency: { type: "string" },
        correspondent: { type: "string" },
        payer: {
          type: "object",
          properties: {
            address: {
              type: "object",
              properties: {
                value: { type: "string" }, // Payer's MSISDN or identifier (e.g., phone number)
              },
              required: ["value"],
            },
            type: { type: "string" }, // Type of payer (e.g., 'MSISDN')
          },
          required: ["address", "type"],
        },
        customerTimestamp: { type: "string", format: "date-time" }, // Timestamp of the request
        statementDescription: { type: "string" }, // Description (4-22 characters)
        country: { type: "string" }, // Country code (e.g., 'ZMB' for Zambia)
        preAuthorisationCode: { type: "string" }, // Pre-authorization code
        metadata: {
          type: "array",
          items: {
            type: "object",
            properties: {
              fieldName: { type: "string" }, // Field name (e.g., 'orderId', 'customerId')
              fieldValue: { type: "string" }, // Value for the field (e.g., 'ORD-123456789')
              isPII: { type: "boolean" }, // Indicates if the field is PII (Personally Identifiable Information)
            },
            required: ["fieldName", "fieldValue"],
          },
        },
      },
      required: [
        "depositId",
        "amount",
        "currency",
        "correspondent",
        "payer",
        "customerTimestamp",
        "statementDescription",
        "country",
        "preAuthorisationCode",
        "metadata",
      ],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          message: { type: "string" },
        },
        required: ["message"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function requestPaymentPageSchema() {
  return {
    tags: ["pawapay"],
    description: "Request a payment page from Pawapay.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        depositId: { type: "string" },
        returnUrl: { type: "string" },
        statementDescription: { type: "string" },
        amount: { type: "string" },
        msisdn: { type: "string" },
        language: { type: "string" },
        country: { type: "string" },
        reason: { type: "string" },
        metadata: {
          type: "array",
          items: {
            type: "object",
            properties: {
              fieldName: { type: "string" },
              fieldValue: { type: "string" },
              isPII: { type: "boolean" },
            },
            required: ["fieldName", "fieldValue"],
          },
        },
      },
      required: [
        "depositId",
        "returnUrl",
        "statementDescription",
        "amount",
        "msisdn",
        "language",
        "country",
        "reason",
        "metadata",
      ],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          message: { type: "string" },
          data: { type: "object" },
        },
        required: ["message"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function pawapayWebhookSchema() {
  return {
    tags: ["pawapay"],
    description: "Handle incoming Pawapay webhook events.",
    security: [], // No authorization required for webhook
    response: {
      200: jsonApi.object({
        properties: {
          received: { type: "boolean" },
        },
        required: ["received"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function requestPayoutSchema() {
  return {
    tags: ["pawapay"],
    description: "Request a payout from Pawapay.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        payoutId: { type: "string" },
        amount: { type: "string" },
        currency: { type: "string" },
        country: { type: "string" },
        correspondent: { type: "string" },
        recipient: {
          type: "object",
          properties: {
            type: { type: "string" }, // MSISDN
            address: {
              type: "object",
              properties: {
                value: { type: "string" }, // Payer's MSISDN or identifier
              },
              required: ["value"],
            },
          },
          required: ["type", "address"],
        },
        customerTimestamp: { type: "string", format: "date-time" },
        statementDescription: { type: "string" },
        metadata: {
          type: "array",
          items: {
            type: "object",
            properties: {
              fieldName: { type: "string" },
              fieldValue: { type: "string" },
              isPII: { type: "boolean" },
            },
            required: ["fieldName", "fieldValue"],
          },
        },
      },
      required: [
        "payoutId",
        "amount",
        "currency",
        "country",
        "correspondent",
        "recipient",
        "customerTimestamp",
        "statementDescription",
        "metadata",
      ],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          message: { type: "string" },
        },
        required: ["message"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function requestRefundSchema() {
  return {
    tags: ["pawapay"],
    description: "Request a refund from Pawapay.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        refundId: { type: "string" },
        depositId: { type: "string" },
        amount: { type: "string" },
        metadata: {
          type: "array",
          items: {
            type: "object",
            properties: {
              fieldName: { type: "string" },
              fieldValue: { type: "string" },
              isPII: { type: "boolean" },
            },
            required: ["fieldName", "fieldValue"],
          },
        },
      },
      required: ["refundId", "depositId", "amount", "metadata"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          message: { type: "string" },
        },
        required: ["message"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function webhookPayoutSchema() {
  return {
    tags: ["pawapay"],
    description: "Handle incoming Pawapay payout webhook events.",
    security: [], // No authorization required for webhook
    response: {
      200: jsonApi.object({
        properties: {
          received: { type: "boolean" },
        },
        required: ["received"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function webhookRefundSchema() {
  return {
    tags: ["pawapay"],
    description: "Handle incoming Pawapay refund webhook events.",
    security: [], // No authorization required for webhook
    response: {
      200: jsonApi.object({
        properties: {
          received: { type: "boolean" },
        },
        required: ["received"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}
