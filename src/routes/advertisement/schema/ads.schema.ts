import { jsonApi } from "../../../utility/fastify-json-api-schema";

// EXISTING SCHEMAS - Keep exactly as they are
export function calculateAdFeeSchema() {
  return {
    tags: ["advertisement"],
    description:
      "Calculate advertisement fee based on start/end date and price.",
    body: jsonApi.object({
      properties: {
        startDate: { type: "string", format: "date-time" },
        endDate: { type: "string", format: "date-time" },
        totalNumberOfProfessionalTypes: { type: "number", minimum: 0 },
      },
      required: ["startDate", "endDate", "totalNumberOfProfessionalTypes"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          totalDays: { type: "number" },
          fees: { type: "number" },
          servicesFees: { type: "number" },
        },
        required: ["totalDays", "fees", "servicesFees"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

// UPDATED - Add StartButton support and new fields
export function requestAdPaymentSchema() {
  return {
    tags: ["advertisement"],
    description:
      "Request payment for an advertisement (creates Stripe/StartButton/Paystack checkout session).",
    body: jsonApi.object({
      properties: {
        adId: { type: "string", format: "uuid" },
        paymentMethodProvider: { 
          type: "string", 
          enum: ["stripe", "startbutton", "paystack"] // Updated to include startbutton, removed paystack_mobile_money
        },
        currency: { 
          type: "string", 
          pattern: "^[A-Z]{3}$",
          description: "Optional currency override (e.g., GHS, KES, USD, INR)" 
        },
        professionalTypes: {
          type: "array",
          items: { type: "string" },
          description: "Array of professional/audience types"
        },
        professionalTypesLength: {
          type: "number",
          minimum: 1,
          description: "Count for fee calculation"
        }
      },
      required: ["adId", "paymentMethodProvider"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          paymentDetailRequest: { type: "object" },
          paymentMethodProvider: { type: "string" },
          advertisement: { type: "object" },
          currencyInfo: { type: "object" },
        },
        required: [
          "success",
          "message",
          "paymentDetailRequest",
          "paymentMethodProvider",
          "advertisement",
        ],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function confirmAdPaymentSchema() {
  return {
    tags: ["advertisement"],
    description: "Confirm advertisement payment after checkout.",
    body: jsonApi.object({
      properties: {
        adId: { type: "string", format: "uuid" },
      },
      required: ["adId"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          advertisement: { type: "object" },
          paymentStatus: { type: "string" },
        },
        required: ["success", "message", "advertisement"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

// NEW SCHEMAS - Following your exact format but with StartButton
export function getPaymentMethodsSchema() {
  return {
    tags: ["advertisement"],
    description: "Get available payment methods for the current user.",
    response: {
      200: jsonApi.object({
        properties: {
          stripe: { 
            type: "object",
            properties: {
              available: { type: "boolean" },
              currency: { type: "string" },
              name: { type: "string" },
            },
            required: ["available", "currency", "name"],
          },
          startbutton: { 
            type: "object",
            properties: {
              available: { type: "boolean" },
              currency: { type: "string" },
              name: { type: "string" },
              providers: { type: "array", items: { type: "string" } },
              recommended: { type: "boolean" },
            },
            required: ["available", "currency", "name"],
          },
          paystack: { 
            type: "object",
            properties: {
              available: { type: "boolean" },
              currency: { type: "string" },
              name: { type: "string" },
              deprecated: { type: "boolean" },
            },
            required: ["available", "currency", "name"],
          },
          userInfo: { 
            type: "object",
            properties: {
              country: { type: "string" },
              currency: { type: "string" },
              phoneCode: { type: "string" },
              region: { type: "string" },
            },
            required: ["currency", "phoneCode"],
          },
        },
        required: ["stripe", "startbutton", "paystack", "userInfo"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function previewPaymentSchema() {
  return {
    tags: ["advertisement"],
    description: "Preview payment amounts in user's local currency.",
    body: jsonApi.object({
      properties: {
        professionalTypes: {
          type: "array",
          items: { type: "string" },
          description: "Array of professional types for targeting"
        },
        startDate: { type: "string", format: "date-time" },
        endDate: { type: "string", format: "date-time" },
      },
      required: ["startDate", "endDate"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          totalDays: { type: "number" },
          breakdown: { 
            type: "object",
            properties: {
              fees: { type: "number" },
              servicesFees: { type: "number" },
              total: { type: "number" },
            },
            required: ["fees", "servicesFees", "total"],
          },
          usd: { 
            type: "object",
            properties: {
              amount: { type: "number" },
              currency: { type: "string" },
              symbol: { type: "string" },
            },
            required: ["amount", "currency", "symbol"],
          },
          local: { 
            type: "object",
            properties: {
              amount: { type: "number" },
              currency: { type: "string" },
              symbol: { type: "string" },
              rate: { type: "number" },
            },
            required: ["amount", "currency", "symbol", "rate"],
          },
          country: { type: "string" },
          supportsStartButton: { type: "boolean" },
          startButtonProviders: { 
            type: "array", 
            items: { type: "string" } 
          },
          region: { type: "string" },
        },
        required: [
          "totalDays", 
          "breakdown", 
          "usd", 
          "local", 
          "supportsStartButton",
          "startButtonProviders"
        ],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function checkPaymentStatusSchema() {
  return {
    tags: ["advertisement"],
    description: "Check payment status for an advertisement.",
    params: jsonApi.object({
      properties: {
        adId: { type: "string", format: "uuid" },
      },
      required: ["adId"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          paymentStatus: { type: "string" },
          paymentData: { type: "object" },
        },
        required: ["success", "paymentStatus"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}