import { jsonApi } from "../../../utility/fastify-json-api-schema";

// **Create Stripe Account Schema**
export function createStripeAccountSchema() {
  return {
    tags: ["stripe"],
    description: "Create a new Stripe account for a user.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        email: { type: "string" },
        fullName: { type: "string" },
        country: { type: "string", default: "US" },
      },
      required: ["email", "fullName"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          account: { type: "object" },
          onboardingLink: { type: "string" },
        },
        required: ["account"],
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

// **Link Bank Account Schema**
export function linkBankAccountSchema() {
  return {
    tags: ["stripe"],
    description: "Link a bank account to an existing Stripe account.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        accountNumber: { type: "string" },
        routingNumber: { type: "string" },
        country: { type: "string" },
        accountHolderName: { type: "string" },
        accountHolderType: { type: "string", enum: ["individual", "company"] },
      },
      required: [
        "accountNumber",
        "routingNumber",
        "country",
        "accountHolderName",
        "accountHolderType",
      ],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          bankAccount: { type: "object" },
        },
        required: ["bankAccount"],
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

// **Create Payout Schema**
export function createPayoutSchema() {
  return {
    tags: ["stripe"],
    description: "Create a payout to a Stripe account.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        stripeAccountId: { type: "string" },
        amount: { type: "integer" }, // Amount in cents
        currency: { type: "string" },
      },
      required: ["stripeAccountId", "amount", "currency"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          payout: { type: "object" },
        },
        required: ["payout"],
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

// **Create Payment Intent Schema**
export function createPaymentIntentSchema() {
  return {
    tags: ["stripe"],
    description: "Create a new payment intent for a transaction.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        amount: { type: "integer" }, // Amount in cents
        currency: { type: "string" },
        paymentMethodTypes: {
          type: "array",
          items: { type: "string" },
        },
        metadata: {
          type: "object",
          additionalProperties: { type: "string" },
        },
      },
      required: ["amount", "currency", "paymentMethodTypes"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          paymentIntent: { type: "object" },
        },
        required: ["paymentIntent"],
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

export function stripeWebhookSchema() {
  return {
    tags: ["stripe"],
    description: "Handle incoming Stripe webhook events.",
    security: [],
    body: jsonApi.object({
      properties: {},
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

export function createCheckoutSchema() {
  return {
    tags: ["stripe"],
    description: "Create a new checkout session for a transaction.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        amount: { type: "integer" }, // Amount in cents
        currency: { type: "string" },
        successUrl: { type: "string" },
        cancelUrl: { type: "string" },
        metadata: {
          type: "object",
          additionalProperties: { type: "string" },
        },
      },
      required: ["amount", "currency", "successUrl"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          checkoutSession: { type: "object" },
        },
        required: ["checkoutSession"],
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

export function getSupportedCurrenciesSchema() {
  return {
    tags: ["payment"],
    description: "Get supported currencies.",
    security: [],
    response: {
      200: jsonApi.object({
        properties: {
          currencies: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: ["currencies"],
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

export function requestAccountOnboardingLink() {
  return {
    tags: ["stripe"],
    description: "Request an onboarding link for a Stripe account.",
    security: [{ bearerAuth: [] }],
    response: {
      200: jsonApi.object({
        properties: {
          data: { type: "object" },
        },
        required: ["data"],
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

export function stripeCompleteOnboardingSchema() {
  return {
    tags: ["stripe"],
    description: "Complete the onboarding process for a Stripe account.",
    security: [{ bearerAuth: [] }],
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
        },
        required: ["success", "message"],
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

export function stripeRetrieveAccountSchema() {
  return {
    tags: ["stripe"],
    description: "Retrieve details of a connected Stripe account.",
    security: [{ bearerAuth: [] }],
    response: {
      200: jsonApi.object({
        properties: {
          id: { type: "string" },
          object: { type: "string", enum: ["account"] },
          business_profile: {
            type: "object",
            properties: {
              annual_revenue: { type: ["number", "null"] },
              estimated_worker_count: { type: ["number", "null"] },
              mcc: { type: ["string", "null"] },
              name: { type: ["string", "null"] },
              product_description: { type: ["string", "null"] },
              support_address: { type: ["object", "null"] },
              support_email: { type: ["string", "null"] },
              support_phone: { type: ["string", "null"] },
              support_url: { type: ["string", "null"] },
              url: { type: ["string", "null"] },
            },
            required: [],
          },
          business_type: { type: ["string", "null"] },
          capabilities: { type: "object" },
          charges_enabled: { type: "boolean" },
          controller: {
            type: "object",
            properties: {
              fees: {
                type: "object",
                properties: {
                  payer: { type: "string" },
                },
                required: ["payer"],
              },
              is_controller: { type: "boolean" },
              losses: {
                type: "object",
                properties: {
                  payments: { type: "string" },
                },
                required: ["payments"],
              },
              requirement_collection: { type: "string" },
              stripe_dashboard: {
                type: "object",
                properties: {
                  type: { type: "string" },
                },
                required: ["type"],
              },
              type: { type: "string" },
            },
            required: ["fees", "is_controller", "losses", "requirement_collection", "stripe_dashboard", "type"],
          },
          country: { type: "string" },
          created: { type: "number" },
          default_currency: { type: "string" },
          details_submitted: { type: "boolean" },
          email: { type: "string" },
          external_accounts: {
            type: "object",
            properties: {
              object: { type: "string" },
              data: { type: "array", items: { type: "object" } },
              has_more: { type: "boolean" },
              total_count: { type: "number" },
              url: { type: "string" },
            },
            required: ["object", "data", "has_more", "total_count", "url"],
          },
          future_requirements: {
            type: "object",
            properties: {
              alternatives: { type: "array", items: { type: "string" } },
              current_deadline: { type: ["string", "null"] },
              currently_due: { type: "array", items: { type: "string" } },
              disabled_reason: { type: ["string", "null"] },
              errors: { type: "array", items: { type: "object" } },
              eventually_due: { type: "array", items: { type: "string" } },
              past_due: { type: "array", items: { type: "string" } },
              pending_verification: { type: "array", items: { type: "string" } },
            },
            required: [],
          },
          login_links: {
            type: "object",
            properties: {
              object: { type: "string" },
              data: { type: "array", items: { type: "object" } },
              has_more: { type: "boolean" },
              total_count: { type: "number" },
              url: { type: "string" },
            },
            required: [],
          },
          metadata: { type: "object" },
          payouts_enabled: { type: "boolean" },
          requirements: {
            type: "object",
            properties: {
              alternatives: { type: "array", items: { type: "string" } },
              current_deadline: { type: ["string", "null"] },
              currently_due: { type: "array", items: { type: "string" } },
              disabled_reason: { type: ["string", "null"] },
              errors: { type: "array", items: { type: "object" } },
              eventually_due: { type: "array", items: { type: "string" } },
              past_due: { type: "array", items: { type: "string" } },
              pending_verification: { type: "array", items: { type: "string" } },
            },
          },
          settings: {
            type: "object",
            properties: {
              bacs_debit_payments: {
                type: "object",
                properties: {
                  display_name: { type: ["string", "null"] },
                  service_user_number: { type: ["string", "null"] },
                },
              },
              branding: {
                type: "object",
                properties: {
                  icon: { type: ["string", "null"] },
                  logo: { type: ["string", "null"] },
                  primary_color: { type: ["string", "null"] },
                  secondary_color: { type: ["string", "null"] },
                },
              },
              card_issuing: {
                type: "object",
                properties: {
                  tos_acceptance: {
                    type: "object",
                    properties: {
                      date: { type: ["number", "null"] },
                      ip: { type: ["string", "null"] },
                    },
                  },
                },
              },
              card_payments: {
                type: "object",
                properties: {
                  decline_on: {
                    type: "object",
                    properties: {
                      avs_failure: { type: "boolean" },
                      cvc_failure: { type: "boolean" },
                    },
                  },
                  statement_descriptor_prefix: { type: ["string", "null"] },
                  statement_descriptor_prefix_kanji: { type: ["string", "null"] },
                  statement_descriptor_prefix_kana: { type: ["string", "null"] },
                },
              },
              dashboard: {
                type: "object",
                properties: {
                  display_name: { type: ["string", "null"] },
                  timezone: { type: "string" },
                },
              },
              invoices: {
                type: "object",
                properties: {
                  default_account_tax_ids: { type: ["string", "null"] },
                },
              },
              payments: {
                type: "object",
                properties: {
                  statement_descriptor: { type: ["string", "null"] },
                  statement_descriptor_kana: { type: ["string", "null"] },
                  statement_descriptor_kanji: { type: ["string", "null"] },
                },
              },
              payouts: {
                type: "object",
                properties: {
                  debit_negative_balances: { type: "boolean" },
                  schedule: {
                    type: "object",
                    properties: {
                      delay_days: { type: "number" },
                      interval: { type: "string" },
                    },
                  },
                  statement_descriptor: { type: ["string", "null"] },
                },
              },
              sepa_debit_payments: { type: "object" },
            },
          },
          tos_acceptance: {
            type: "object",
            properties: {
              date: { type: ["number", "null"] },
              ip: { type: ["string", "null"] },
              user_agent: { type: ["string", "null"] },
            },
          },
          type: { type: "string" },
        },
        required: ["id", "object", "country", "created", "default_currency", "email", "type"],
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

export function generateStripeDashboardLinkSchema() {
  return {
    tags: ['stripe'],
    summary: 'Generate Stripe dashboard login link for a connected account',
    params: jsonApi.object({
      properties: {
        accountId: { type: 'string' },
      },
      required: ['accountId'],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          url: { type: 'string' },
        },
        required: ['url'],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: 'string' },
          message: {type: 'string' },
        },
        required: ['error', 'message'],
      } as const),
    },
  };
}