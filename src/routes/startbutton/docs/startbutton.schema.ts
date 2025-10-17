import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function createStartButtonPaymentSchema() {
  return {
    tags: ["startbutton"],
    description: "Initialize a StartButton payment",
    body: jsonApi.object({
      properties: {
        amount: {
          type: "number",
          description: "Payment amount in fractional units (kobo for NGN, pesewas for GHS)",
          minimum: 100, // Minimum 1.00 in major currency
        },
        currency: {
          type: "string",
          description: "ISO currency code",
          enum: ["NGN", "GHS", "KES", "ZAR", "UGX", "RWF", "TZS", "ZMW", "MWK", "XOF", "XAF", "USD", "EUR", "GBP"],
        },
        customer: jsonApi.object({
          properties: {
            email: {
              type: "string",
              format: "email",
              description: "Customer email address (required by StartButton)",
            },
            firstName: {
              type: "string",
              description: "Customer first name",
              maxLength: 50,
            },
            lastName: {
              type: "string",
              description: "Customer last name", 
              maxLength: 50,
            },
            phone: {
              type: "string",
              description: "Customer phone number",
              maxLength: 20,
            },
          },
          required: ["email"],
        }),
        reference: {
          type: "string",
          description: "Your unique payment reference",
          maxLength: 100,
        },
        metadata: {
          type: "object",
          description: "Additional metadata for the transaction",
          additionalProperties: true,
        },
        redirectUrl: {
          type: "string",
          pattern: "^https?://",
          description: "Success redirect URL (overrides dashboard setting)",
        },
        webhookUrl: {
          type: "string", 
          pattern: "^https?://",
          description: "Webhook endpoint URL (overrides dashboard setting)",
        },
        paymentMethods: {
          type: "array",
          items: { type: "string" },
          description: "Restrict payment methods available to customer",
        },
      },
      required: ["amount", "currency", "customer"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: {
            type: "object",
            properties: {
              paymentUrl: { 
                type: "string",
                description: "StartButton payment URL for customer"
              },
              reference: { 
                type: "string",
                description: "Transaction reference"
              },
            },
            required: ["paymentUrl"],
          },
        },
        required: ["success", "message", "data"],
      } as const),
      400: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["success", "error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["success", "error", "message"],
      } as const),
    },
  };
}

export function verifyStartButtonPaymentSchema() {
  return {
    tags: ["startbutton"],
    description: "Verify a StartButton payment transaction",
    params: jsonApi.object({
      properties: {
        reference: {
          type: "string",
          description: "Payment reference to verify",
        },
      },
      required: ["reference"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: {
            type: "object",
            properties: {
              _id: { 
                type: "string",
                description: "StartButton internal transaction ID"
              },
              transactionReference: { type: "string" },
              userTransactionReference: { type: "string" },
              amount: { 
                type: "number", 
                description: "Transaction amount in fractional units"
              },
              initialAmount: {
                type: "number",
                description: "Initial transaction amount"
              },
              currency: { type: "string" },
              status: { 
                type: "string",
                enum: ["initiated", "pending", "verified", "successful", "failed", "abandoned"],
                description: "StartButton transaction status"
              },
              transType: {
                type: "string",
                description: "Transaction type (e.g., 'collection')"
              },
              customerEmail: { type: "string" },
              merchantId: { type: "string" },
              paymentPartnerId: { type: "string" },
              isRecurrent: { type: "boolean" },
              postProcess: { 
                type: ["object", "null"],
                additionalProperties: true
              },
              paymentCode: { type: "string" },
              feeAmount: { type: "number" },
              narration: { type: "string" },
              metadata: { 
                type: "object", 
                additionalProperties: true,
                description: "Transaction metadata"
              },
              createdAt: { 
                type: "string",
                format: "date-time",
                description: "Transaction creation timestamp"
              },
              updatedAt: { 
                type: "string",
                format: "date-time", 
                description: "Last update timestamp"
              }
            },
            required: ["_id", "transactionReference", "amount", "currency", "status", "createdAt"],
            additionalProperties: true,
          },
        },
        required: ["success", "message", "data"],
      } as const),
      404: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" }
        },
        required: ["success", "error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" }
        },
        required: ["success", "error", "message"],
      } as const),
    },
  };
}

export function getSupportedCurrenciesSchema() {
  return {
    tags: ["startbutton"],
    description: "Get currencies and payment methods supported by StartButton",
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: {
            type: "object",
            additionalProperties: jsonApi.object({
              properties: {
                code: { type: "string", description: "Currency code" },
                name: { type: "string", description: "Currency name" },
                symbol: { type: "string", description: "Currency symbol" },
                supported: { type: "boolean", description: "Whether currency is supported" },
                providers: {
                  type: "array",
                  items: { type: "string" },
                  description: "Available payment methods"
                },
              },
              required: ["code", "name", "symbol", "supported", "providers"],
            }),
          },
        },
        required: ["success", "message", "data"],
      } as const),
      500: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["success", "error", "message"],
      } as const),
    },
  };
}

export function getTransactionDetailsSchema() {
  return {
    tags: ["startbutton"],
    description: "Get detailed information about a StartButton transaction",
    params: jsonApi.object({
      properties: {
        reference: {
          type: "string",
          description: "Transaction reference",
        },
      },
      required: ["reference"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: {
            type: "object",
            properties: {
              reference: { type: "string" },
              status: { 
                type: "string",
                enum: ["initiated", "pending", "verified", "successful", "failed", "abandoned"]
              },
              amount: { type: "number" },
              currency: { type: "string" },
            },
            required: ["reference", "status"],
          },
        },
        required: ["success", "message", "data"],
      } as const),
      404: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["success", "error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["success", "error", "message"],
      } as const),
    },
  };
}

export function checkCurrencySupportSchema() {
  return {
    tags: ["startbutton"],
    description: "Check if a specific currency is supported by StartButton",
    params: jsonApi.object({
      properties: {
        currency: {
          type: "string",
          description: "Currency code to check (e.g., NGN, GHS)",
          pattern: "^[A-Z]{3}$",
        },
      },
      required: ["currency"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          currency: { type: "string", description: "Currency code checked" },
          supported: { type: "boolean", description: "Whether currency is supported" },
          paymentMethods: {
            type: "array",
            items: { type: "string" },
            description: "Available payment methods for this currency"
          },
        },
        required: ["success", "message", "currency", "supported", "paymentMethods"],
      } as const),
      500: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["success", "error", "message"],
      } as const),
    },
  };
}