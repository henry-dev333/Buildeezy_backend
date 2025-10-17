import { jsonApi } from "../../../utility/fastify-json-api-schema";

// **Create Paystack Payment Schema**
export function createPaystackPaymentSchema() {
  return {
    tags: ["paystack"],
    description: "Initialize a new Paystack payment.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        email: { type: "string" },
        amount: { type: "number" },
        currency: { type: "string", default: "NGN" },
        reference: { type: "string" },
        callback_url: { type: "string" },
        metadata: {
          type: "object",
          additionalProperties: true,
        },
        channels: {
          type: "array",
          items: { type: "string" },
          default: ["card", "bank", "ussd", "qr", "mobile_money", "bank_transfer"],
        },
      },
      required: ["email", "amount"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          payment: { type: "object" },
        },
        required: ["payment"],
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

// **Verify Paystack Payment Schema**
export function verifyPaystackPaymentSchema() {
  return {
    tags: ["paystack"],
    description: "Verify a Paystack payment.",
    security: [{ bearerAuth: [] }],
    params: jsonApi.object({
      properties: {
        reference: { type: "string" },
      },
      required: ["reference"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          status: { type: "boolean" },
          message: { type: "string" },
          data: { type: "object" },
        },
        required: ["status"],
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

// **Get Banks Schema**
export function getBanksSchema() {
  return {
    tags: ["paystack"],
    description: "Get list of supported banks.",
    security: [],
    querystring: jsonApi.object({
      properties: {
        country: { type: "string", default: "nigeria" },
      },
    }),
    response: {
      200: jsonApi.object({
        properties: {
          status: { type: "boolean" },
          message: { type: "string" },
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                slug: { type: "string" },
                code: { type: "string" },
                longcode: { type: "string" },
                gateway: { type: "string" },
                pay_with_bank: { type: "boolean" },
                active: { type: "boolean" },
                country: { type: "string" },
                currency: { type: "string" },
                type: { type: "string" },
                id: { type: "number" },
                createdAt: { type: "string" },
                updatedAt: { type: "string" },
              },
            },
          },
        },
        required: ["status", "data"],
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

// **Resolve Account Schema** - Fixed error response
export function resolveAccountSchema() {
  return {
    tags: ["paystack"],
    description: "Resolve bank account details.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        account_number: { type: "string" },
        bank_code: { type: "string" },
      },
      required: ["account_number", "bank_code"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          status: { type: "boolean" },
          message: { type: "string" },
          data: {
            type: "object",
            properties: {
              account_number: { type: "string" },
              account_name: { type: "string" },
              bank_id: { type: "number" },
            },
          },
        },
        required: ["status"],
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

// **Create Transfer Recipient Schema**
export function createTransferRecipientSchema() {
  return {
    tags: ["paystack"],
    description: "Create a transfer recipient.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        type: { type: "string", enum: ["nuban", "mobile_money", "basa"] },
        name: { type: "string" },
        account_number: { type: "string" },
        bank_code: { type: "string" },
        currency: { type: "string", default: "NGN" },
        description: { type: "string" },
        metadata: {
          type: "object",
          additionalProperties: true,
        },
      },
      required: ["type", "name", "account_number", "bank_code"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          status: { type: "boolean" },
          message: { type: "string" },
          data: { type: "object" },
        },
        required: ["status"],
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

// **Initiate Transfer Schema**
export function initiateTransferSchema() {
  return {
    tags: ["paystack"],
    description: "Initiate a transfer (payout).",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        source: { type: "string", default: "balance" },
        amount: { type: "number" },
        recipient: { type: "string" },
        reason: { type: "string" },
        currency: { type: "string", default: "NGN" },
        reference: { type: "string" },
        metadata: {
          type: "object",
          additionalProperties: true,
        },
      },
      required: ["amount", "recipient"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          status: { type: "boolean" },
          message: { type: "string" },
          data: { type: "object" },
        },
        required: ["status"],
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

// **Setup Paystack Recipient Schema**
export function setupPaystackRecipientSchema() {
  return {
    tags: ["paystack"],
    description: "Setup Paystack recipient for user.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        bank_code: { type: "string" },
        account_number: { type: "string" },
        account_name: { type: "string" },
      },
      required: ["bank_code", "account_number"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          recipientCode: { type: "string" },
          accountName: { type: "string" },
        },
        required: ["success", "message"],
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

// **Get User Payment Methods Schema** - Fixed response type
export function getUserPaymentMethodsSchema() {
  return {
    tags: ["user"],
    description: "Get user's payment methods.",
    security: [{ bearerAuth: [] }],
    response: {
      200: jsonApi.object({
        properties: {
          stripe: {
            type: "object",
            properties: {
              accountId: { type: ["string", "null"] },
              customerId: { type: ["string", "null"] },
            },
            required: ["accountId", "customerId"],
          },
          paystack: {
            type: "object",
            properties: {
              customerId: { type: ["string", "null"] },
              recipientCode: { type: ["string", "null"] },
              subaccountCode: { type: ["string", "null"] },
              bankDetails: {
                type: "object",
                properties: {
                  bankName: { type: ["string", "null"] },
                  bankCode: { type: ["string", "null"] },
                  accountNumber: { type: ["string", "null"] },
                  accountName: { type: ["string", "null"] },
                },
                required: ["bankName", "bankCode", "accountNumber", "accountName"],
              },
            },
            required: ["customerId", "recipientCode", "subaccountCode", "bankDetails"],
          },
        },
        required: ["stripe", "paystack"],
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

// **Update Bank Details Schema**
export function updateBankDetailsSchema() {
  return {
    tags: ["user"],
    description: "Update user's bank details.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        bank_name: { type: "string" },
        bank_code: { type: "string" },
        account_number: { type: "string" },
      },
      required: ["bank_name", "bank_code", "account_number"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          accountName: { type: "string" },
        },
        required: ["success", "message"],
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

// **Create Subaccount Schema**
export function createSubaccountSchema() {
  return {
    tags: ["paystack"],
    description: "Create Paystack subaccount for marketplace.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        business_name: { type: "string" },
        settlement_bank: { type: "string" },
        account_number: { type: "string" },
        percentage_charge: { type: "number" },
        description: { type: "string" },
      },
      required: ["business_name", "settlement_bank", "account_number", "percentage_charge"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          subaccountCode: { type: "string" },
        },
        required: ["success", "message"],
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

// **Paystack Webhook Schema** - Fixed error response
export function paystackWebhookSchema() {
  return {
    tags: ["paystack"],
    description: "Handle incoming Paystack webhook events.",
    security: [],
    body: jsonApi.object({
      properties: {
        event: { type: "string" },
        data: { type: "object" },
      },
      required: ["event", "data"],
    }),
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
    },
  };
}