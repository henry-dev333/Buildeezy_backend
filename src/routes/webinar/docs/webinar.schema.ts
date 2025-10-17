import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function createWebinarSchema() {
  return {
    tags: ["webinar"],
    description: "Create a new webinar with live stream and chat.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        type: { type: "string" },
        title: { type: "string" },
        description: { type: "string" },
        totalParticipants: { type: "number" },
        totalDurationInMinutes: { type: "number" },
        totalFees: { type: "number" },
        totalServicesFees: { type: "number" },
        startDate: { type: "string", format: "date-time" },
        timeZone: { type: "string" },
        audienceTypes: {
          type: "array",
          items: { type: "string" },
        },
        professions: {
          type: "array",
          items: { type: "string" },
        },
        assets: {
          type: "array",
          items: { type: "string" },
        },
        businessName: { type: "string" },
        brandLogo: { type: "string" },
        adDurationInDays: { type: "number" },
        banner: { type: "string" },
        theme: { type: "string" },
        fontStyle: { type: "string" },
        agenda: { type: "string" },
        faqs: {
          type: "array",
          items: {
            type: "object",
            properties: {
              question: { type: "string" },
              answer: { type: "string" },
            },
          },
        },
        callToAction: { type: "string" },
        callToActionUrl: { type: "string" },
      },
      required: ["type", "title", "startDate"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          id: { type: "string", format: "uuid" },
          type: { type: "string" },
          title: { type: "string" },
          description: { type: "string" },
          startDate: { type: "string", format: "date-time" },
          timeZone: { type: "string" },
          callId: { type: "string" },
          chatId: { type: "string" },
          userId: { type: "number" },
          status: { type: "string" },
          totalParticipants: { type: "number" },
          totalDurationInMinutes: { type: "number" },
          totalFees: { type: "number" },
          totalServicesFees: { type: "number" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
        required: [
          "id",
          "type",
          "title",
          "startDate",
          "callId",
          "chatId",
          "userId",
          "status",
          "createdAt",
          "updatedAt",
        ],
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

export function getAllUpcomingWebinarsSchema() {
  return {
    tags: ["webinar"],
    description: "Get all upcoming webinars after the current date.",
    security: [{ bearerAuth: [] }],
    querystring: jsonApi.object({
      properties: {
        page: { type: "string", minimum: 1, default: 1 },
        pageSize: { type: "string", minimum: 5, default: 20 },
      },
      required: [],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                type: { type: "string" },
                title: { type: "string" },
                description: { type: "string" },
                startDate: { type: "string", format: "date-time" },
                callId: { type: "string" },
                chatId: { type: "string" },
                userId: { type: "number" },
                status: { type: "string" },
                createdAt: { type: "string", format: "date-time" },
                updatedAt: { type: "string", format: "date-time" },
              },
              required: [
                "id",
                "type",
                "title",
                "startDate",
                "callId",
                "chatId",
                "userId",
                "status",
                "createdAt",
                "updatedAt",
              ],
            },
          },
          meta: jsonApi.object({
            properties: {
              page: { type: "number" },
              totalPages: { type: "number" },
              totalRecords: { type: "number" },
            },
            required: ["page", "totalPages", "totalRecords"],
          } as const),
        },
        required: ["data", "meta"],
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

export function registerWebinarSchema() {
  return {
    tags: ["webinar"],
    description: "Register a user for a webinar.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        webinarId: { type: "string" },
      },
      required: ["webinarId"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          webinarId: { type: "string" },
          startDate: { type: "string" },
          timeZone: { type: "string" },
          status: { type: "string" },
          callId: { type: "string" },
        },
        required: ["webinarId", "startDate", "timeZone", "status"],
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

export function getWebinarByIdSchema() {
  return {
    tags: ["webinar"],
    description: "Get webinar details by ID.",
    security: [{ bearerAuth: [] }],
    params: jsonApi.object({
      properties: {
        id: { type: "string", format: "uuid" },
      },
      required: ["id"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          id: { type: "string", format: "uuid" },
          type: { type: "string" },
          title: { type: "string" },
          description: { type: "string" },
          startDate: { type: "string", format: "date-time" },
          callId: { type: "string" },
          chatId: { type: "string" },
          streamData: { type: "object" },
          streamChatData: { type: "object" },
          userId: { type: "number" },
          status: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          registeredUsers: {
            type: "array",
            items: jsonApi.object({
              properties: {
                id: { type: "number" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                avatar: { type: "string" },
              },
              required: ["id", "firstName", "lastName"],
            } as const),
          },
        },
        required: [
          "id",
          "type",
          "title",
          "startDate",
          "callId",
          "chatId",
          "streamData",
          "streamChatData",
          "userId",
          "status",
          "createdAt",
          "updatedAt",
        ],
      } as const),
      404: jsonApi.object({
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

export function calculateWebinarFeeSchema() {
  return {
    tags: ["webinar"],
    security: [{ bearerAuth: [] }],
    description:
      "Calculate the webinar fee based on participants and duration.",
    body: jsonApi.object({
      properties: {
        totalParticipants: { type: "number", minimum: 1 },
        totalDurationInMinutes: { type: "number", minimum: 1 },
      },
      required: ["totalParticipants", "totalDurationInMinutes"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          fees: { type: "number" },
          servicesFees: { type: "number" },
          totalDurationInMinutes: { type: "number" },
          totalParticipants: { type: "number" },
        },
        required: [
          "fees",
          "servicesFees",
          "totalDurationInMinutes",
          "totalParticipants",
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

export function requestWebinarPaymentSchema() {
  return {
    tags: ["webinar"],
    description: "Request payment for webinar",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        webinarId: {
          type: "string",
          format: "uuid",
          description: "UUID of the webinar"
        },
        paymentMethodProvider: {
          type: "string",
          enum: ["stripe", "paystack", "paystack_mobile_money"],
          description: "Payment provider to use"
        },
        currency: {
          type: "string",
          minLength: 3,
          maxLength: 3,
          pattern: "^[A-Z]{3}$",
          description: "Currency code (e.g., USD, GHS, KES, UGX, NGN)",
          examples: ["USD", "GHS", "KES", "UGX", "NGN"]
        }
      },
      required: ["webinarId", "paymentMethodProvider"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          paymentDetailRequest: { type: "object" },
          paymentMethodProvider: { type: "string" },
          webinar: { type: "object" },
          currencyInfo: {
            type: "object",
            properties: {
              originalUSD: { type: "number" },
              localAmount: { type: "number" },
              currency: { type: "string" },
              exchangeRate: { type: "number" },
              countryDetected: { type: "string" },
              supportsMobileMoney: { type: "boolean" }
            }
          }
        },
        required: ["success", "message", "paymentDetailRequest", "paymentMethodProvider", "webinar"]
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

export function confirmWebinarPaymentSchema() {
  return {
    tags: ["webinar"],
    security: [{ bearerAuth: [] }],
    description: "Confirm a webinar payment after checkout.",
    body: jsonApi.object({
      properties: {
        webinarId: { type: "string", format: "uuid" },
      },
      required: ["webinarId"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          webinar: { type: "object" },
        },
        required: ["success", "message", "webinar"],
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

export function updateWebinarSchema() {
  return {
    tags: ["webinar"],
    description: "Update an existing webinar.",
    security: [{ bearerAuth: [] }],
    params: jsonApi.object({
      properties: {
        id: { type: "string", format: "uuid" },
      },
      required: ["id"],
    }),
    body: jsonApi.object({
      properties: {
        type: { type: "string" },
        title: { type: "string" },
        description: { type: "string" },
        mediaFile: { type: "string" },
        startDate: { type: "string", format: "date-time" },
        status: { type: "string" },
        totalParticipants: { type: "number" },
        totalDurationInMinutes: { type: "number" },
        totalFees: { type: "number" },
        totalServicesFees: { type: "number" },
        audienceTypes: {
          type: "array",
          items: { type: "string" },
        },
        professions: {
          type: "array",
          items: { type: "string" },
        },
        assets: {
          type: "array",
          items: { type: "string" },
        },
        businessName: { type: "string" },
        webinarId: { type: "string" },
        brandLogo: { type: "string" },
        adDurationInDays: { type: "number" },
        banner: { type: "string" },
        theme: { type: "string" },
        fontStyle: { type: "string" },
        agenda: {
          type: "array",
          items: { type: "string" },
        },
        faqs: {
          type: "array",
          items: {
            type: "object",
            properties: {
              question: { type: "string" },
              answer: { type: "string" },
            },
          },
        },
        callToAction: { type: "string" },
        callToActionUrl: { type: "string" },
      },
    }),
    response: {
      200: jsonApi.object({
        properties: {},
      } as const),
      404: jsonApi.object({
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

// Fixed schema functions for the new webinar payment endpoints

export function getWebinarPaymentMethodsSchema() {
  return {
    tags: ["webinar"],
    description: "Get available payment methods for webinar",
    security: [{ bearerAuth: [] }],
    response: {
      200: jsonApi.object({
        properties: {
          stripe: {
            type: "object",
            properties: {
              available: { type: "boolean" },
              currency: { type: "string" },
              name: { type: "string" }
            },
            required: ["available", "currency", "name"]
          },
          paystack: {
            type: "object",
            properties: {
              available: { type: "boolean" },
              currency: { type: "string" },
              name: { type: "string" }
            },
            required: ["available", "currency", "name"]
          },
          paystack_mobile_money: {
            type: "object",
            properties: {
              available: { type: "boolean" },
              currency: { type: "string" },
              name: { type: "string" },
              providers: {
                type: "array",
                items: { type: "string" }
              }
            },
            required: ["available", "currency", "name", "providers"]
          },
          userInfo: {
            type: "object",
            properties: {
              country: { type: "string" },
              currency: { type: "string" },
              phoneCode: { type: "string" }
            },
            required: ["country", "currency", "phoneCode"]
          }
        },
        required: ["stripe", "paystack", "paystack_mobile_money", "userInfo"]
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

export function previewWebinarPaymentSchema() {
  return {
    tags: ["webinar"],
    description: "Preview webinar payment amounts in different currencies",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        totalParticipants: {
          type: "number",
          minimum: 1,
          description: "Expected number of webinar participants"
        },
        totalDurationInMinutes: {
          type: "number",
          minimum: 1,
          description: "Duration of webinar in minutes"
        }
      },
      required: ["totalParticipants", "totalDurationInMinutes"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          breakdown: {
            type: "object",
            properties: {
              fees: { type: "number" },
              servicesFees: { type: "number" },
              total: { type: "number" }
            },
            required: ["fees", "servicesFees", "total"]
          },
          usd: {
            type: "object",
            properties: {
              amount: { type: "number" },
              currency: { type: "string" },
              symbol: { type: "string" }
            },
            required: ["amount", "currency", "symbol"]
          },
          local: {
            type: "object",
            properties: {
              amount: { type: "number" },
              currency: { type: "string" },
              symbol: { type: "string" },
              rate: { type: "number" }
            },
            required: ["amount", "currency", "symbol", "rate"]
          },
          country: { type: "string" },
          supportsMobileMoney: { type: "boolean" },
          mobileMoneyProviders: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["breakdown", "usd", "local", "country", "supportsMobileMoney", "mobileMoneyProviders"]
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

export function checkWebinarPaymentStatusSchema() {
  return {
    tags: ["webinar"],
    description: "Check webinar payment status",
    security: [{ bearerAuth: [] }],
    params: jsonApi.object({
      properties: {
        webinarId: {
          type: "string",
          format: "uuid",
          description: "UUID of the webinar"
        }
      },
      required: ["webinarId"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          paymentStatus: {
            type: "string"
          },
          paymentData: { type: "object" },
          message: { type: "string" }
        },
        required: ["success"] // Only success is always present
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