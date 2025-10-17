import { EntityManager } from "typeorm";
import { Advertisement } from "../../../database/entity/Advertisement";
import { ADMIN_PERMISSION_TYPE } from "../../../database/entity/Permission";
import {
  approveAd,
  bulkApproveAds,
  flagAd,
  getAdStatistics,
  getFormattedAdsData,
  rejectAd,
} from "../../../domain/admin/ads";
import { findUsersByAudienceTypes } from "../../../domain/user/findUser";
import { AppFastifyInstance } from "../../../openapi";
import { sendWhatsAppAlertToMultipleUsers } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { AuthorizeHooks } from "../../authorizeRequestHook";

interface AdResponse {
  data: Array<{
    id: string;
    adPost: string;
    postInitiator: string;
    initiatorId: number;
    category: string;
    startDate: string | null;
    finishDate: string | null;
    flagged: boolean;
    spend: string;
    market: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    businessName: string | null;
    headline: string | null;
    description: string | null;
    adType: string | null;
    totalBudget: number | null;
    totalDays: number | null;
    paymentStatus: string | null;
    expireAt: string | null;
  }>;
  meta: {
    page: number;
    totalPages: number;
    totalRecords: number;
  };
  statistics?: {
    totalPosts: number;
    adsForApproval: number;
    flaggedAds: number;
  };
}

interface AdStatisticsResponse {
  statistics: {
    totalPosts: number;
    adsForApproval: number;
    flaggedAds: number;
  };
}

export function registerAdsController(app: AppFastifyInstance) {
  return ({
    entityManager,
    authorizeHooks,
  }: {
    entityManager: EntityManager;
    authorizeHooks: AuthorizeHooks;
  }) => {
    // GET endpoint for fetching ads data with filtering and statistics
    app.route({
      method: "GET",
      url: "/admin/ads",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([ADMIN_PERMISSION_TYPE.VIEW_ADS])
      ],
      schema: getAdsSchema(),
      handler: async (req, reply) => {
        try {
          const {
            page = 1,
            pageSize = 10,
            search,
            category,
            status = "pending",
            includeStatistics = true,
          } = req.query as any;

          // Validate pagination parameters
          if (page < 1) {
            return reply.status(400).send({
              error: "Page number must be greater than 0",
            });
          }

          if (pageSize < 1 || pageSize > 100) {
            return reply.status(400).send({
              error: "Page size must be between 1 and 100",
            });
          }

          const response = await getFormattedAdsData(
            entityManager,
            page,
            pageSize,
            search,
            category,
            status,
            includeStatistics
          );

          return reply.status(200).send(response);
        } catch (err) {
          console.error("Error fetching ads data:", err);

          if (err instanceof Error) {
            if (err.message.includes("invalid input syntax")) {
              return reply.status(400).send({
                error: "Invalid query parameters",
              });
            }
          }

          return reply.status(500).send({
            error: "Internal Server Error",
            ...(process.env.NODE_ENV === "development" && {
              details: err instanceof Error ? err.message : "Unknown error",
            }),
          });
        }
      },
    });

    // GET endpoint for fetching ads statistics only
    app.route({
      method: "GET",
      url: "/admin/ads/statistics",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([ADMIN_PERMISSION_TYPE.VIEW_ADS])
      ],
      schema: getAdStatisticsSchema(),
      handler: async (req, reply) => {
        try {
          const statistics = await getAdStatistics(entityManager);
          return reply.status(200).send({ statistics });
        } catch (err) {
          console.error("Error fetching ads statistics:", err);
          return reply.status(500).send({
            error: "Internal Server Error",
            ...(process.env.NODE_ENV === "development" && {
              details: err instanceof Error ? err.message : "Unknown error",
            }),
          });
        }
      },
    });

    // POST endpoint for approving an ad
    app.route({
      method: "POST",
      url: "/admin/ads/:id/approve",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([ADMIN_PERMISSION_TYPE.APPROVE_ADS])
      ],
      schema: getApproveAdSchema(),
      handler: async (req, reply) => {
        try {
          const { id } = req.params as any;

          // UUID validation (basic check)
          if (!id || id.length !== 36) {
            return reply.status(400).send({
              error: "Invalid ad ID format",
            });
          }

          const result = await approveAd(entityManager, id);

          if (!result.success) {
            return reply.status(400).send({
              error: result.message,
            });
          }
          const targetAds = await entityManager.findOne(Advertisement, {
            where: {
              id: id,
            }
          });

          // find all users with the audience types
          const userTypes = targetAds.audience.map((audience) => audience);
      
          const users = await findUsersByAudienceTypes({ entityManager })({
            userTypes,
          }).getMany();
          console.log("🚀 ~ file: ads.ctrl.ts:283 ~ handler: ~ users:", users);

          // send notification to all users after ads approval
          await sendWhatsAppAlertToMultipleUsers("GENERAL_NOTIFICATION", users.map((user) => ({
            phoneNumber: user.phoneNumber,
            receiverName: `${user.firstName} ${user.lastName || ""}`.trim(), // receiver_name
            appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/dashboard/view/${targetAds.id}`,
          })));

          return reply.status(200).send({
            message: result.message,
            success: true,
          });
        } catch (err) {
          console.error("Error approving ad:", err);
          return reply.status(500).send({
            error: "Internal Server Error",
            ...(process.env.NODE_ENV === "development" && {
              details: err instanceof Error ? err.message : "Unknown error",
            }),
          });
        }
      },
    });

    // POST endpoint for rejecting an ad
    app.route({
      method: "POST",
      url: "/admin/ads/:id/reject",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([ADMIN_PERMISSION_TYPE.REJECT_ADS])
      ],
      schema: getRejectAdSchema(),
      handler: async (req, reply) => {
        try {
          const { id } = req.params as any;
          const { reason } = req.body as any;

          // UUID validation (basic check)
          if (!id || id.length !== 36) {
            return reply.status(400).send({
              error: "Invalid ad ID format",
            });
          }

          const result = await rejectAd(entityManager, id, reason);

          if (!result.success) {
            return reply.status(400).send({
              error: result.message,
            });
          }

          return reply.status(200).send({
            message: result.message,
            success: true,
          });
        } catch (err) {
          console.error("Error rejecting ad:", err);
          return reply.status(500).send({
            error: "Internal Server Error",
            ...(process.env.NODE_ENV === "development" && {
              details: err instanceof Error ? err.message : "Unknown error",
            }),
          });
        }
      },
    });

    // POST endpoint for flagging an ad
    app.route({
      method: "POST",
      url: "/admin/ads/:id/flag",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([ADMIN_PERMISSION_TYPE.FLAG_ADS])
      ],
      schema: getFlagAdSchema(),
      handler: async (req, reply) => {
        try {
          const { id } = req.params as any;
          const { reason } = req.body as any;

          // UUID validation (basic check)
          if (!id || id.length !== 36) {
            return reply.status(400).send({
              error: "Invalid ad ID format",
            });
          }

          const result = await flagAd(entityManager, id, reason);

          if (!result.success) {
            return reply.status(400).send({
              error: result.message,
            });
          }

          return reply.status(200).send({
            message: result.message,
            success: true,
          });
        } catch (err) {
          console.error("Error flagging ad:", err);
          return reply.status(500).send({
            error: "Internal Server Error",
            ...(process.env.NODE_ENV === "development" && {
              details: err instanceof Error ? err.message : "Unknown error",
            }),
          });
        }
      },
    });

    // POST endpoint for bulk approving ads
    app.route({
      method: "POST",
      url: "/admin/ads/bulk-approve",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([ADMIN_PERMISSION_TYPE.BULK_APPROVE_ADS])
      ],
      schema: getBulkApproveSchema(),
      handler: async (req, reply) => {
        try {
          const { adIds } = req.body as any;

          if (!Array.isArray(adIds) || adIds.length === 0) {
            return reply.status(400).send({
              error: "Ad IDs array is required and cannot be empty",
            });
          }

          // Validate all IDs are UUIDs
          const validIds = adIds.every(
            (id) => typeof id === "string" && id.length === 36
          );
          if (!validIds) {
            return reply.status(400).send({
              error: "All ad IDs must be valid UUIDs",
            });
          }

          const result = await bulkApproveAds(entityManager, adIds);

          return reply.status(200).send({
            message: result.message,
            success: result.success,
            approvedCount: result.approvedCount,
          });
        } catch (err) {
          console.error("Error bulk approving ads:", err);
          return reply.status(500).send({
            error: "Internal Server Error",
            ...(process.env.NODE_ENV === "development" && {
              details: err instanceof Error ? err.message : "Unknown error",
            }),
          });
        }
      },
    });
  };
}

function getAdsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Get ads data with enhanced filtering and optional statistics",
    tags: ["admin", "ads"],
    querystring: jsonApi.object({
      properties: {
        page: { type: "integer", default: 1, minimum: 1 },
        pageSize: { type: "integer", default: 10, minimum: 1, maximum: 100 },
        search: {
          type: "string",
          description: "Search by ad title, initiator name, or ad ID",
        },
        category: {
          type: "string",
          description: "Filter by ad category",
        },
        status: {
          type: "string",
          enum: ["pending", "active", "expired", "flagged", "all"],
          default: "pending",
          description: "Filter by ad status",
        },
        includeStatistics: {
          type: "boolean",
          default: false,
          description: "Include statistics in response",
        },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "array",
            items: jsonApi.object({
              properties: {
                id: { type: "string" },
                adPost: { type: "string" },
                postInitiator: { type: "string" },
                initiatorId: { type: "number" },
                category: { type: "string" },
                startDate: { type: "string" },
                finishDate: { type: "string" },
                flagged: { type: "boolean" },
                spend: { type: "string" },
                market: { type: "string" },
                status: { type: "string" },
                createdAt: { type: "string" },
                updatedAt: { type: "string" },
                businessName: { type: "string" },
                headline: { type: "string" },
                description: { type: "string" },
                adType: { type: "string" },
                totalBudget: { type: "number" },
                totalDays: { type: "number" },
                paymentStatus: { type: "string" },
                expireAt: { type: "string" },
                documents: {
                  type: "array",
                  items: { type: "string" },
                },
              },
              required: ["id", "adPost", "postInitiator"],
            } as const),
          },
          meta: {
            type: "object",
            properties: {
              page: { type: "number" },
              totalPages: { type: "number" },
              totalRecords: { type: "number" },
            },
            required: ["page", "totalPages", "totalRecords"],
          },
          statistics: {
            type: "object",
            properties: {
              totalPosts: { type: "number" },
              adsForApproval: { type: "number" },
              flaggedAds: { type: "number" },
            },
          },
        },
        required: ["data", "meta"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      403: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          details: { type: "string" },
        },
        required: ["error"],
      } as const),
    },
  } as const;
}

function getAdStatisticsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Get ads statistics",
    tags: ["admin", "ads"],
    response: {
      200: jsonApi.object({
        properties: {
          statistics: {
            type: "object",
            properties: {
              totalPosts: { type: "number" },
              adsForApproval: { type: "number" },
              flaggedAds: { type: "number" },
            },
            required: ["totalPosts", "adsForApproval", "flaggedAds"],
          },
        },
        required: ["statistics"],
      } as const),
      403: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          details: { type: "string" },
        },
        required: ["error"],
      } as const),
    },
  } as const;
}

function getApproveAdSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Approve an ad",
    tags: ["admin", "ads"],
    params: jsonApi.object({
      properties: {
        id: { type: "string", description: "Ad ID" },
      },
      required: ["id"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: "string" },
          success: { type: "boolean" },
        },
        required: ["message", "success"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      403: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          details: { type: "string" },
        },
        required: ["error"],
      } as const),
    },
  } as const;
}

function getRejectAdSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Reject an ad",
    tags: ["admin", "ads"],
    params: jsonApi.object({
      properties: {
        id: { type: "string", description: "Ad ID" },
      },
      required: ["id"],
    } as const),
    body: jsonApi.object({
      properties: {
        reason: { type: "string", description: "Rejection reason" },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: "string" },
          success: { type: "boolean" },
        },
        required: ["message", "success"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      403: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          details: { type: "string" },
        },
        required: ["error"],
      } as const),
    },
  } as const;
}

function getFlagAdSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Flag an ad",
    tags: ["admin", "ads"],
    params: jsonApi.object({
      properties: {
        id: { type: "string", description: "Ad ID" },
      },
      required: ["id"],
    } as const),
    body: jsonApi.object({
      properties: {
        reason: { type: "string", description: "Flag reason" },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: "string" },
          success: { type: "boolean" },
        },
        required: ["message", "success"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      403: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          details: { type: "string" },
        },
        required: ["error"],
      } as const),
    },
  } as const;
}

function getBulkApproveSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Bulk approve ads",
    tags: ["admin", "ads"],
    body: jsonApi.object({
      properties: {
        adIds: {
          type: "array",
          items: { type: "string" },
          description: "Array of ad IDs to approve",
        },
      },
      required: ["adIds"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: "string" },
          success: { type: "boolean" },
          approvedCount: { type: "number" },
        },
        required: ["message", "success", "approvedCount"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      403: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          details: { type: "string" },
        },
        required: ["error"],
      } as const),
    },
  } as const;
}