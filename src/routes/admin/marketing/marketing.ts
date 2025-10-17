import * as formidable from "formidable";
import * as jwt from "jsonwebtoken"; // Add this import
import { EntityManager } from "typeorm";
import { User } from "../../../database/entity/User"; // Adjust path to your User entity
import {
  CreateMailRequest,
  SendGridNativeCampaignService,
} from "../../../domain/admin/marketing";
import { findUsersByAudienceTypes } from "../../../domain/user/findUser";
import { AppFastifyInstance, authorizedRoute } from "../../../openapi";
import { sendWhatsAppAlertToMultipleUsers } from "../../../services/messageBird";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import PubnubService from "../../../domain/pubnub/pubnub.service";

async function getUserFromRequest(req: any, entityManager: EntityManager) {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new Error("No valid authorization header");
    }

    const token = authHeader.substring(7);

    // Decode JWT (adjust based on your JWT library)
    const decoded = jwt.verify(token, process.env.TOKEN_PRIVATE_KEY) as any;

    // Get user from database
    const user = await entityManager.getRepository(User).findOne({
      where: { id: decoded.userId }, // Adjust if your JWT uses different field (e.g., decoded.id)
    });

    if (!user) {
      throw new Error("User not found");
    }

    return user;
  } catch (error) {
    console.error("Error getting user from request:", error);
    throw new Error("Authentication failed");
  }
}

export function registerSendGridEmailController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    const sendGridService = new SendGridNativeCampaignService(
      process.env.SENDGRID_API_KEY,
      entityManager
    );

    // Get campaigns for table display
    app.typedRoute({
      method: "GET",
      url: "/marketing/campaigns",
      schema: getCampaignsSchema(),
      handler: async (req, reply) => {
        try {
          const {
            page = 1,
            pageSize = 10,
            status,
            search,
          } = req.query as {
            page?: number;
            pageSize?: number;
            status?: "draft" | "sent" | "scheduled";
            search?: string;
          };

          let data;
          if (search) {
            // data = await sendGridService.searchCampaignsForTable(search, page, pageSize);
          } else {
            data = await sendGridService.getCampaignsForTable(
              page,
              pageSize,
              status
            );
          }

          return reply.status(200).send({
            data,
          });
        } catch (error) {
          console.error("🚀 ~ getCampaigns ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while fetching campaigns data.",
          });
        }
      },
    });

    // Create new mail campaign
    app.typedRoute({
      method: "POST",
      url: "/marketing/campaigns",
      schema: {
        security: [{ bearerAuth: [] }],
        description: "Create a new email campaign with file uploads",
        summary: "Create marketing campaign with files",
        tags: ["marketing"],
        consumes: ["multipart/form-data"],
        produces: ["application/json"],
        response: {
          201: jsonApi.object({
            properties: {
              data: {
                type: "object",
                additionalProperties: true,
              },
              message: { type: "string" },
            },
            required: ["data", "message"],
          } as const),
          400: jsonApi.object({
            properties: {
              error: { type: "string" },
              details: { type: "string" },
            },
            required: ["error"],
          } as const),
          401: authorizedRoute.unauthorizedResponse(),
          500: jsonApi.object({
            properties: {
              error: { type: "string" },
              details: { type: "string" },
            },
            required: ["error"],
          } as const),
        } as const,
      },
      handler: async (req, reply) => {
        try {
          // 1. Get authenticated user from request
          const user = await getUserFromRequest(req, entityManager);

          // 2. Prepare sender info from authenticated user
          const senderInfo = {
            email: user.email,
            name:
              `${user.firstName} ${user.lastName || ""}`.trim() || user.email,
          };

          console.log("📧 Campaign will be sent from:", senderInfo);

          const form = new formidable.IncomingForm({
            maxFileSize: 10 * 1024 * 1024, // 10MB limit
            multiples: true, // Allow multiple files
          });

          // Parse multipart form data
          const {
            files,
            fields,
          }: { files: formidable.Files; fields: formidable.Fields } =
            await new Promise((resolve, reject) => {
              form.parse(req.raw, (err, fields, files) => {
                if (err) {
                  reject(err);
                } else {
                  resolve({ files, fields });
                }
              });
            });

          // Extract files array properly - Fix for the File type issue
          const uploadedFiles: formidable.File[] = [];

          if (files) {
            // Check all possible file field names
            const fileFields = ["uploaded_files", "files", "file"];

            for (const fieldName of fileFields) {
              if (files[fieldName]) {
                const fileData = files[fieldName];
                if (Array.isArray(fileData)) {
                  // Filter out any invalid files
                  uploadedFiles.push(
                    ...fileData.filter((f) => f && f.filepath)
                  );
                } else if (fileData && fileData.filepath) {
                  uploadedFiles.push(fileData);
                }
                break;
              }
            }
          }

          // Helper function to extract string from formidable field
          const getFieldValue = (field: formidable.Fields[string]): string => {
            if (Array.isArray(field)) {
              return field[0] as string;
            }
            return field as string;
          };

          const mailData: CreateMailRequest = {
            subject: getFieldValue(fields.subject),
            description: getFieldValue(fields.description),
            audience_type: getFieldValue(fields.audience_type) as any,
            channel_type: getFieldValue(fields.channel_type) as any,
            uploaded_files:
              uploadedFiles.length > 0 ? uploadedFiles : undefined,
            send_immediately:
              getFieldValue(fields.send_immediately) === "true" || true,
            schedule_at: getFieldValue(fields.schedule_at) || undefined,
          };
          const admin_id = getFieldValue(fields.profile_id)

          // Validate required fields
          if (!mailData.subject)
            return reply.status(400).send({ error: "Subject is required" });
          if (!mailData.audience_type)
            return reply.status(400).send({ error: "Audience type is required" });
          if (!mailData.channel_type)
            return reply.status(400).send({ error: "Channel type is required" });
          if (!mailData.description)
            return reply.status(400).send({ error: "Description is required" });

          console.log("Processing campaign with files:", {
            subject: mailData.subject,
            audience_type: mailData.audience_type,
            channel_type: mailData.channel_type,
            files_count: uploadedFiles.length,
            file_names: uploadedFiles.map(
              (f) => f.originalFilename || "unnamed"
            ),
            file_sizes: uploadedFiles.map((f) => f.size),
          });

          // Find users by audience type
          const userTypes = mailData.audience_type === "all" ? "all" : [mailData.audience_type];
          const users = await findUsersByAudienceTypes({ entityManager })({ userTypes }).getMany();

          // Handle by channel type
          const channels = typeof mailData.channel_type === "string"
            ? mailData.channel_type.split(",").map((v) => v.trim())
            : mailData.channel_type;

          // Validate channel list
          if (!channels?.length) {
            return reply.status(400).send({
              error: "Invalid or missing channel_type.",
              details: "Must include at least one of: email, in_app, wa_sms.",
            });
          }

          const results: Record<string, any> = {};

          for (const channel of channels) {
            switch (channel) {
              case "email": {
                console.log("📩 Sending EMAIL campaign...");
                const campaign = await sendGridService.createMailFromForm(mailData, senderInfo);
                results.email = campaign || {};
                break;
              }

              case "in_app": {
                console.log("💬 Sending IN-APP campaign via PubNub...");
                const inAppResult = await PubnubService.sendMessageToUsers(
                  admin_id,
                  users,
                  mailData.description
                );
                console.log("in-app-result--------------", inAppResult);
                results.in_app = inAppResult;
                break;
              }

              case "wa_sms": {
                console.log("📱 Sending WHATSAPP/SMS campaign...");
                const waResponse = await sendWhatsAppAlertToMultipleUsers(
                  "GENERAL_NOTIFICATION",
                  users.map((u) => ({
                    phoneNumber: u.phoneNumber,
                    receiverName: `${u.firstName} ${u.lastName || ""}`.trim(),
                    appLink: `${u.email}`,
                  }))
                );
                results.wa_sms = waResponse || {};
                break;
              }

              default:
                console.warn(`⚠️ Skipping invalid channel type: ${channel}`);
            }
          }

          return reply.status(201).send({
            data: results,
            message: `Campaign(s) sent successfully via: ${channels.join(", ")}`,
          });
        } catch (error) {
          console.error("🚀 ~ createCampaignWithFiles ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while creating the campaign.",
            details: error.message,
          });
        }
      },
    });

    // Get specific campaign by ID
    // app.typedRoute({
    //   method: "GET",
    //   url: "/marketing/campaigns/:campaignId",
    //   schema: getCampaignByIdSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { campaignId } = req.params as { campaignId: string };

    //       const campaign = await sendGridService.getCampaignById(campaignId);

    //       return reply.status(200).send({
    //         data: campaign,
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ getCampaignById ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while fetching campaign details.",
    //       });
    //     }
    //   },
    // });

    // Update campaign
    // app.typedRoute({
    //   method: "PUT",
    //   url: "/marketing/campaigns/:campaignId",
    //   schema: updateCampaignSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { campaignId } = req.params as { campaignId: string };
    //       const updateData = req.body;

    //       const campaign = await sendGridService.updateCampaign(campaignId, updateData);

    //       return reply.status(200).send({
    //         data: campaign,
    //         message: "Campaign updated successfully",
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ updateCampaign ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while updating the campaign.",
    //       });
    //     }
    //   },
    // });

    // Delete campaign
    // app.typedRoute({
    //   method: "DELETE",
    //   url: "/marketing/campaigns/:campaignId",
    //   schema: deleteCampaignSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { campaignId } = req.params as { campaignId: string };

    //       await sendGridService.deleteCampaign(campaignId);

    //       return reply.status(200).send({
    //         message: "Campaign deleted successfully",
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ deleteCampaign ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while deleting the campaign.",
    //       });
    //     }
    //   },
    // });

    // Schedule or send campaign
    // app.typedRoute({
    //   method: "POST",
    //   url: "/marketing/campaigns/:campaignId/schedule",
    //   schema: scheduleCampaignSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { campaignId } = req.params as { campaignId: string };
    //       const { send_at } = req.body as { send_at?: string };

    //       let result;
    //       if (send_at) {
    //         const sendDate = new Date(send_at);
    //         result = await sendGridService.scheduleEmailCampaign(campaignId, sendDate);
    //       } else {
    //         result = await sendGridService.sendEmailCampaign(campaignId);
    //       }

    //       return reply.status(200).send({
    //         data: result,
    //         message: send_at ? "Campaign scheduled successfully" : "Campaign sent successfully",
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ scheduleCampaign ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while scheduling the campaign.",
    //       });
    //     }
    //   },
    // });

    // Duplicate campaign
    // app.typedRoute({
    //   method: "POST",
    //   url: "/marketing/campaigns/:campaignId/duplicate",
    //   schema: duplicateCampaignSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { campaignId } = req.params as { campaignId: string };
    //       const { name } = req.body as { name: string };

    //       const duplicatedCampaign = await sendGridService.duplicateCampaign(campaignId);

    //       // Update the name if provided
    //       if (name && duplicatedCampaign.id) {
    //         await sendGridService.updateCampaign(duplicatedCampaign.id, { name });
    //       }

    //       return reply.status(201).send({
    //         data: duplicatedCampaign,
    //         message: "Campaign duplicated successfully",
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ duplicateCampaign ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while duplicating the campaign.",
    //       });
    //     }
    //   },
    // });

    // Bulk operations
    // app.typedRoute({
    //   method: "POST",
    //   url: "/marketing/campaigns/bulk",
    //   schema: bulkActionsSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { campaign_ids, action } = req.body as {
    //         campaign_ids: string[];
    //         action: 'delete' | 'duplicate' | 'send';
    //       };

    //       const results = await sendGridService.bulkCampaignActions(campaign_ids, action);

    //       return reply.status(200).send({
    //         data: results,
    //         message: `Bulk ${action} operation completed`,
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ bulkActions ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while performing bulk operations.",
    //       });
    //     }
    //   },
    // });

    // Get campaign analytics
    // app.typedRoute({
    //   method: "GET",
    //   url: "/marketing/campaigns/:campaignId/analytics",
    //   schema: getCampaignAnalyticsSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { campaignId } = req.params as { campaignId: string };

    //       const campaign = await sendGridService.getCampaignById(campaignId);

    //       // Get analytics based on campaign categories
    //       let analytics = campaign.stats || {};
    //       if (campaign.categories && campaign.categories.length > 0) {
    //         analytics = await sendGridService.getCampaignStatsByCategory(campaign.categories[0]);
    //       }

    //       return reply.status(200).send({
    //         data: {
    //           campaign_id: campaignId,
    //           ...analytics,
    //         },
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ getCampaignAnalytics ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while fetching campaign analytics.",
    //       });
    //     }
    //   },
    // });

    // Get contact lists (simplified - returns empty array for now)
    app.typedRoute({
      method: "GET",
      url: "/marketing/lists",
      schema: getContactListsSchema(),
      handler: async (req, reply) => {
        try {
          // For now, return empty array as the service doesn't have contact list management
          const lists = [];

          return reply.status(200).send({
            data: lists,
          });
        } catch (error) {
          console.error("🚀 ~ getContactLists ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while fetching contact lists.",
          });
        }
      },
    });

    // Get verified senders (simplified - returns empty array for now)
    app.typedRoute({
      method: "GET",
      url: "/marketing/senders",
      schema: getVerifiedSendersSchema(),
      handler: async (req, reply) => {
        try {
          // For now, return empty array as the service doesn't have sender management
          const senders = [];

          return reply.status(200).send({
            data: senders,
          });
        } catch (error) {
          console.error("🚀 ~ getVerifiedSenders ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while fetching verified senders.",
          });
        }
      },
    });

    // Get global statistics
    // app.typedRoute({
    //   method: "GET",
    //   url: "/marketing/stats",
    //   schema: getGlobalStatsSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { start_date, end_date, aggregated_by = 'day' } = req.query as {
    //         start_date: string;
    //         end_date: string;
    //         aggregated_by?: 'day' | 'week' | 'month';
    //       };

    //       // Get dashboard data which includes summary stats
    //       const dashboard = await sendGridService.getCampaignDashboard();

    //       return reply.status(200).send({
    //         data: {
    //           start_date,
    //           end_date,
    //           aggregated_by,
    //           stats: dashboard.summary,
    //         },
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ getGlobalStats ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while fetching global statistics.",
    //       });
    //     }
    //   },
    // });

    // Process SendGrid webhooks (simplified - just logs events)
    app.typedRoute({
      method: "POST",
      url: "/marketing/webhooks/events",
      schema: processWebhooksSchema(),
      handler: async (req, reply) => {
        try {
          const events = req.body as any[];

          // Log webhook events for now
          console.log(`Received ${events.length} webhook events:`, events);

          return reply.status(200).send({
            message: "Webhook events processed successfully",
          });
        } catch (error) {
          console.error("🚀 ~ processWebhooks ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while processing webhook events.",
          });
        }
      },
    });

    // Send simple email (new endpoint)
    // app.typedRoute({
    //   method: "POST",
    //   url: "/marketing/send-simple",
    //   schema: sendSimpleEmailSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { to, subject, html, from, options } = req.body as {
    //         to: string | string[];
    //         subject: string;
    //         html: string;
    //         from: { email: string; name: string };
    //         options?: {
    //           text?: string;
    //           replyTo?: string;
    //           categories?: string[];
    //           templateId?: string;
    //           templateData?: any;
    //         };
    //       };

    //       const result = await sendGridService.sendSimpleEmail(to, subject, html, from, options);

    //       return reply.status(200).send({
    //         data: result,
    //         message: "Email sent successfully",
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ sendSimpleEmail ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while sending the email.",
    //       });
    //     }
    //   },
    // });

    // Get dynamic templates
    // app.typedRoute({
    //   method: "GET",
    //   url: "/marketing/templates",
    //   schema: getTemplatesSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const templates = await sendGridService.getDynamicTemplates();

    //       return reply.status(200).send({
    //         data: templates,
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ getTemplates ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while fetching templates.",
    //       });
    //     }
    //   },
    // });

    // Validate emails
    // app.typedRoute({
    //   method: "POST",
    //   url: "/marketing/validate-emails",
    //   schema: validateEmailsSchema(),
    //   handler: async (req, reply) => {
    //     try {
    //       const { emails } = req.body as { emails: string[] };

    //       const result = await sendGridService.validateEmails(emails);

    //       return reply.status(200).send({
    //         data: result,
    //       });
    //     } catch (error) {
    //       console.error("🚀 ~ validateEmails ~ error:", error);
    //       return reply.status(500).send({
    //         error: "An error occurred while validating emails.",
    //       });
    //     }
    //   },
    // });
  };
}

// Schema definitions
function getCampaignsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description:
      "Get campaigns for table display with pagination and filtering",
    summary: "Retrieve campaigns data for marketing table",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    querystring: jsonApi.object({
      properties: {
        page: {
          type: "number",
          description: "Page number for pagination",
          default: 1,
        },
        pageSize: {
          type: "number",
          description: "Number of items per page",
          default: 10,
        },
        status: {
          type: "string",
          enum: ["draft", "sent", "scheduled"],
          description: "Filter campaigns by status",
        },
        search: {
          type: "string",
          description: "Search campaigns by name or subject",
        },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            properties: {
              campaigns: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: true,
                },
              },
              summary: {
                type: "object",
                additionalProperties: true,
              },
              pagination: {
                type: "object",
                additionalProperties: true,
              },
            },
          },
        },
        required: ["data"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function createCampaignSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Create a new email campaign",
    summary: "Create new marketing campaign",
    tags: ["marketing"],
    consumes: ["multipart/form-data"],
    produces: ["application/json"],
    body: jsonApi.object({
      properties: {
        subject: {
          type: "string",
          description: "Email subject line",
        },

        description: {
          type: "string",
          description: "Campaign description/content",
        },

        files: {
          type: "array",
          items: {
            type: "object",
            description: "Uploaded file",
          },
        },
        audience_type: {
          type: "string",
        },
      },
      required: ["subject", "description", "audience_type"],
    } as const),
    response: {
      201: jsonApi.object({
        properties: {
          data: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              status: { type: "string" },
              created_at: { type: "string" },
              updated_at: { type: "string" },
            },
            additionalProperties: true,
          },
          message: { type: "string" },
        },
        required: ["data", "message"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          details: { type: "object" },
        },
        required: ["error"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function getCampaignByIdSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get campaign details by ID",
    summary: "Retrieve specific campaign",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        campaignId: {
          type: "string",
          description: "Campaign ID",
        },
      },
      required: ["campaignId"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function updateCampaignSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Update campaign (only works for draft campaigns)",
    summary: "Update marketing campaign",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        campaignId: {
          type: "string",
          description: "Campaign ID",
        },
      },
      required: ["campaignId"],
    } as const),
    body: jsonApi.object({
      properties: {
        name: { type: "string" },
        subject: { type: "string" },
        from_email: { type: "string" },
        from_name: { type: "string" },
        reply_to: { type: "string" },
        html_content: { type: "string" },
        plain_content: { type: "string" },
        recipients: {
          type: "array",
          items: { type: "string" },
        },
        categories: {
          type: "array",
          items: { type: "string" },
        },
        template_id: { type: "string" },
        template_data: { type: "object" },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
          },
          message: { type: "string" },
        },
        required: ["data", "message"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function deleteCampaignSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Delete campaign (only works for draft campaigns)",
    summary: "Delete marketing campaign",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        campaignId: {
          type: "string",
          description: "Campaign ID",
        },
      },
      required: ["campaignId"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: "string" },
        },
        required: ["message"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function scheduleCampaignSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Schedule or send campaign immediately",
    summary: "Schedule marketing campaign",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        campaignId: {
          type: "string",
          description: "Campaign ID",
        },
      },
      required: ["campaignId"],
    } as const),
    body: jsonApi.object({
      properties: {
        send_at: {
          type: "string",
          format: "date-time",
          description: "Schedule time (ISO string). Omit to send immediately",
        },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
          },
          message: { type: "string" },
        },
        required: ["data", "message"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function duplicateCampaignSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Duplicate an existing campaign",
    summary: "Duplicate marketing campaign",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        campaignId: {
          type: "string",
          description: "Campaign ID to duplicate",
        },
      },
      required: ["campaignId"],
    } as const),
    body: jsonApi.object({
      properties: {
        name: {
          type: "string",
          description: "New campaign name",
        },
      },
    } as const),
    response: {
      201: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
          },
          message: { type: "string" },
        },
        required: ["data", "message"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function bulkActionsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Perform bulk operations on multiple campaigns",
    summary: "Bulk campaign operations",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    body: jsonApi.object({
      properties: {
        campaign_ids: {
          type: "array",
          items: { type: "string" },
          description: "Array of campaign IDs",
        },
        action: {
          type: "string",
          enum: ["delete", "duplicate", "send"],
          description: "Bulk action to perform",
        },
      },
      required: ["campaign_ids", "action"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: true,
            },
          },
          message: { type: "string" },
        },
        required: ["data", "message"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function getCampaignAnalyticsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get detailed campaign analytics",
    summary: "Retrieve campaign analytics",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        campaignId: {
          type: "string",
          description: "Campaign ID",
        },
      },
      required: ["campaignId"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function getContactListsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get all contact lists",
    summary: "Retrieve contact lists",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: true,
            },
          },
        },
        required: ["data"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function getVerifiedSendersSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get all verified senders",
    summary: "Retrieve verified senders",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: true,
            },
          },
        },
        required: ["data"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function getGlobalStatsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get global email statistics",
    summary: "Retrieve global statistics",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    querystring: jsonApi.object({
      properties: {
        start_date: {
          type: "string",
          format: "date",
          description: "Start date (YYYY-MM-DD)",
        },
        end_date: {
          type: "string",
          format: "date",
          description: "End date (YYYY-MM-DD)",
        },
        aggregated_by: {
          type: "string",
          enum: ["day", "week", "month"],
          description: "Aggregation period",
          default: "day",
        },
      },
      required: ["start_date", "end_date"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function processWebhooksSchema() {
  return {
    description: "Process SendGrid webhook events",
    summary: "Handle SendGrid webhooks",
    tags: ["marketing"],
    consumes: ["application/json"],
    produces: ["application/json"],
    body: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: true,
      },
    },
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: "string" },
        },
        required: ["message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}
