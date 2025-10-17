import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { findUser } from "../../../domain/user/findUser";
import { EnhancedExternalRatingArgs, giveRatingWithoutJob } from "../../../domain/rating/giveRating";
import { FirebaseMessaging, sendNotification } from "../../../domain/Notification/sendNotification";
import { sendWhatsAppAlert } from "../../../services/messageBird";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";
import { ContractorTempData, TEMP_CONTRACTOR_STATUS } from "../../../database/entity/ContractorTempData";
import { USER_TYPE } from "../../../database/entity/User";
import { REVIEW_TYPE } from "../../../database/entity/Rating";

export { registerGiveExternalRatingToJobController };

function registerGiveExternalRatingToJobController(app: AppFastifyInstance) {
  return ({
    entityManager,
    firebaseMessaging,
  }: {
    entityManager: EntityManager;
    firebaseMessaging: FirebaseMessaging;
  }) => {
    app.typedRoute({
      method: "POST",
      url: "/rating",
      schema: giveExternalRatingSchema(),
      handler: async (req, reply) => {
        try {
          // Extract and validate request data
          const requestData = req.body?.data;
          if (!requestData) {
            return reply.status(400).send({
              errors: [{ title: "Invalid Request", detail: "Missing request data" }],
            });
          }

          const {
            type,
            userId,
            jobId,
            customJobDetails,
            customServiceDetails,
            reviewType, // NEW: Review type
            isTemporaryContractor,
            tempContractorDetails,
            startDate,
            endDate,
            ...payload
          } = requestData;

          console.log('🔍 Backend received userId:', userId, 'type:', typeof userId);
          console.log('🔍 Backend received reviewType:', reviewType);
          console.log('🔍 Backend received isTemporaryContractor:', isTemporaryContractor);

          // Convert string dates to Date objects
          const convertedStartDate = startDate ? new Date(startDate) : undefined;
          const convertedEndDate = endDate ? new Date(endDate) : undefined;

          // Validate date conversion
          if (startDate && isNaN(convertedStartDate?.getTime() || 0)) {
            return reply.status(400).send({
              errors: [{ title: "Invalid Start Date", detail: "Start date must be a valid date string" }],
            });
          }

          if (endDate && isNaN(convertedEndDate?.getTime() || 0)) {
            return reply.status(400).send({
              errors: [{ title: "Invalid End Date", detail: "End date must be a valid date string" }],
            });
          }

          // Determine review type if not provided and ensure it's the correct enum type
          const finalReviewType: REVIEW_TYPE = reviewType === 'contractor_reviewing_client' 
            ? REVIEW_TYPE.CONTRACTOR_REVIEWING_CLIENT 
            : REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR;

          // Handle temporary contractor rating (client reviewing external contractor)
          if (isTemporaryContractor && finalReviewType === REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR) {
            if (!tempContractorDetails || typeof tempContractorDetails !== 'object') {
              return reply.status(400).send({
                errors: [{ title: "Missing Temporary Contractor Details", detail: "Temporary contractor details are required" }],
              });
            }

            const tempId = (tempContractorDetails as any).id;
            const tempFirstName = (tempContractorDetails as any).firstName;
            const tempLastName = (tempContractorDetails as any).lastName;
            const tempEmail = (tempContractorDetails as any).email;

            if (!tempId || !tempFirstName || !tempLastName || !tempEmail) {
              return reply.status(400).send({
                errors: [{ title: "Invalid Temporary Contractor Details", detail: "Missing required fields: id, firstName, lastName, email" }],
              });
            }

            // Verify the temp contractor belongs to the client making the review
            const tempContractor = await entityManager
              .getRepository(ContractorTempData)
              .findOne({
                where: {
                  id: Number(tempId),
                  invitedByUserId: req.authorizedUserId,
                  status: TEMP_CONTRACTOR_STATUS.PENDING,
                },
              });

            if (!tempContractor) {
              return reply.status(400).send({
                errors: [{ title: "Invalid Temporary Contractor", detail: "Temporary contractor not found or access denied" }],
              });
            }

            // Create rating for temporary contractor
            const tempRating = await giveRatingWithoutJob({ entityManager })({
              userId: req.authorizedUserId,
              targetUserId: null,
              payload: {
                ...payload,
                reviewType: REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR,
                tempContractorId: tempContractor.id,
                tempContractorEmail: tempContractor.email,
                tempContractorFirstName: tempContractor.firstName,
                tempContractorLastName: tempContractor.lastName,
                isPending: true,
                jobId: (jobId === 'other' || jobId === 'custom') ? null : jobId,
                customJobDetails: (jobId === 'other' || jobId === 'custom') ? customJobDetails : null,
                customServiceDetails,
                startDate: convertedStartDate,
                endDate: convertedEndDate,
              },
            });

            // send in-app notification to the invited recipient (temporary contractor will receive when they register)
            await sendNotification({ entityManager, firebaseMessaging })({
              type: NOTIFICATION_TYPE.REVIEW_RECEIVED,
              actorId: req.authorizedUserId,
              recipientId: null,
              ratingId: tempRating.id,
            }).catch((e) => console.log('Failed to send in-app notification for temp contractor review', e));

            // attempt to send WhatsApp alert to the temp contractor's provided email/phone if available
            try {
              // We don't have the temp contractor phone here in the tempContractor record necessarily,
              // but the tempContractor entity includes email; if phone exists, send WhatsApp using that.
              const phoneNumber = (tempContractor as any).phoneNumber || null;
              const actorName = (req as any).authorizedUserName || '';
              if (phoneNumber) {
                await sendWhatsAppAlert({
                  phoneNumber,
                  template: 'REVIEW_RECEIVED',
                  receiverName: `${tempContractor.firstName} ${tempContractor.lastName}`.trim(),
                  contentArgs: [ `${actorName || 'Someone'} has reviewed your profile` ],
                  appLink: process.env.FRONTEND_URL || '',
                });
              }
            } catch (e) {
              console.log('Failed to send WhatsApp for temp contractor review', e);
            }
            return reply.status(201).send({
              message: "Review submitted successfully. It will be linked to the contractor when they complete their registration.",
              reviewId: tempRating.id,
              isPending: true,
            });
          }

          // Check if the user is trying to rate themselves
          if (userId && userId == req.authorizedUserId) {
            return reply.status(400).send({
              errors: [{ title: "You cannot give a rating to yourself", detail: "You cannot give a rating to yourself" }],
            });
          }

          // Handle userId conversion
          let actualUserId;
          if (typeof userId === 'string') {
            const parsed = parseInt(userId, 10);
            actualUserId = isNaN(parsed) ? userId : parsed;
          } else if (typeof userId === 'number') {
            actualUserId = userId;
          } else {
            return reply.status(400).send({
              errors: [{ title: "Invalid User ID", detail: "User ID must be a number or string" }],
            });
          }

          console.log('🔍 Processed actualUserId:', actualUserId, 'type:', typeof actualUserId);

          // Find the target user
          const user = actualUserId ? await findUser({ entityManager })(actualUserId) : null;

          // If user exists, proceed to create a rating
          if (user) {
            const enhancedPayload: EnhancedExternalRatingArgs = {
              // Core rating fields from payload
              quality: payload.quality,
              timelineMeeetings: payload.timelineMeeetings,
              costing: payload.costing,
              experince: payload.experince,
              likes: payload.likes,
              dislikes: payload.dislikes,
              
              // Optional reason fields
              qualityReason: payload.qualityReason,
              timelineMeeetingsReason: payload.timelineMeeetingsReason,
              costingReason: payload.costingReason,
              experinceReason: payload.experinceReason,
              
              // Location fields
              country: payload.country,
              city: payload.city,
              
              // Services and cost
              services: payload.services,
              cost: payload.cost,
              
              // Enhanced fields
              reviewType: finalReviewType,
              jobId: (jobId === 'other' || jobId === 'custom') ? null : jobId,
              customJobDetails: (jobId === 'other' || jobId === 'custom') ? customJobDetails : null,
              customServiceDetails,
              isPending: false,
              startDate: convertedStartDate,
              endDate: convertedEndDate,
            };

            console.log('🔍 Enhanced payload for regular user:', enhancedPayload);

            const newRating = await giveRatingWithoutJob({ entityManager })({
              userId: req.authorizedUserId,
              targetUserId: actualUserId,
              payload: enhancedPayload,
            });

            // Send appropriate notification based on review type
            const notificationType = finalReviewType === REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR 
              ? NOTIFICATION_TYPE.REVIEW_RECEIVED 
              : NOTIFICATION_TYPE.REVIEW_RECEIVED; // You might want to create a separate notification type

            await sendNotification({ entityManager, firebaseMessaging })({
              type: notificationType,
              actorId: req.authorizedUserId,
              recipientId: actualUserId,
              ratingId: newRating.id,
            });

            // Send WhatsApp alert to recipient (non-blocking)
            try {
              // Attempt to fetch actor (reviewer) name for a nicer message
              let actorName = '';
              try {
                const actor = await findUser({ entityManager })(req.authorizedUserId);
                if (actor) actorName = `${actor.firstName || ''} ${actor.lastName || ''}`.trim();
              } catch (e) {
                // ignore failures to fetch actor name
              }

              // recipient phone number - assume user.phoneNumber exists on the found user
              const recipientPhone = (user as any).phoneNumber;
              if (recipientPhone) {
                await sendWhatsAppAlert({
                  phoneNumber: recipientPhone,
                  template: 'REVIEW_RECEIVED',
                  receiverName: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
                  contentArgs: [ `${actorName || 'Someone'} has reviewed your profile` ],
                  appLink: process.env.FRONTEND_URL || '',
                });
              }
            } catch (e) {
              console.log('Failed to send WhatsApp alert for new rating', e);
            }

            return reply.status(201).send({
              message: "Created new review",
              reviewId: newRating.id,
              isPending: false,
            });
          }

          // If no user found, return a 404 error
          return reply.status(404).send({
            errors: [{ title: "User not found", detail: "Target user not found" }],
          });

        } catch (err) {
          console.log('🚀 ~ Rating Controller Error:', err);
          
          // Handle duplicate rating error
          if (err.message && err.message.includes('already submitted')) {
            return reply.status(409).send({
              errors: [{ title: "Duplicate Review", detail: err.message }],
            });
          }
          
          // Handle unique constraint violation
          if (err.code === '23505' || err.name === 'QueryFailedError') {
            return reply.status(409).send({
              errors: [{ title: "Duplicate Review", detail: "You have already submitted a review for this job" }],
            });
          }
          
          if (err.name === "EntityNotFoundError") {
            return reply.status(404).send({
              errors: [{ title: "User not found", detail: "Target user not found" }],
            });
          }
          return reply.status(500).send({
            errors: [{ title: err.message || "Internal Server Error", detail: err.message || "Failed to submit review" }],
          });
        }
      },
    });
  };
}

function giveExternalRatingSchema() {
  return {
    description: "Rate a user who is either in the app or external.",
    summary: "Submit a rating for a user or external contractor/client.",
    tags: ["rating"],
    consumes: ["application/json"],
    produces: ["application/json"],

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type("post_rating"),
            userId: { type: "number" },
            jobId: { type: "string" },
            customJobDetails: { type: "string" },
            customServiceDetails: { type: "string" },
            
            // NEW: Review type
            reviewType: { 
              type: "string", 
              enum: ["client_reviewing_contractor", "contractor_reviewing_client"],
              default: "client_reviewing_contractor"
            },
            
            // Existing temporary contractor fields
            isTemporaryContractor: { type: "boolean", default: false },
            tempContractorDetails: {
              type: "object",
              nullable: true,
              properties: {
                id: { type: "number" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                email: { type: "string", format: "email" },
              },
              required: ["id", "firstName", "lastName", "email"],
            },
            
            // Location fields
            country: { 
              type: "object",
              nullable: true,
              properties: {
                name: { type: "string" },
                flag: { type: "string" },
                isoCode: { type: "string" },
                currency: { type: "string" },
                latitude: { type: "string" },
                longitude: { type: "string" },
                phoneCode: { type: "string" },
                timezones: { 
                  type: "array",
                  items: { type: "object" }
                }
              },
              required: ["name"]
            },
            city: { 
              type: "object",
              nullable: true,
              properties: {
                name: { type: "string" },
                latitude: { type: "string" },
                longitude: { type: "string" },
                stateCode: { type: "string" },
                countryCode: { type: "string" }
              },
              required: ["name"]
            },
            
            // Rating fields
            quality: { type: "number", enum: [1, 2, 3, 4, 5] },
            qualityReason: { type: "string" },
            timelineMeeetings: { type: "number", enum: [1, 2, 3, 4, 5] },
            timelineMeeetingsReason: { type: "string" },
            costing: { type: "number", enum: [1, 2, 3, 4, 5] },
            costingReason: { type: "string" },
            experince: { type: "number", enum: [1, 2, 3, 4, 5] },
            experinceReason: { type: "string" },
            
            // Review text fields
            likes: { type: "string" },
            dislikes: { type: "string" },
            
            // Date fields
            startDate: { type: "string" },
            endDate: { type: "string" },
            
            // Other fields
            cost: { type: "string" },
            services: { 
              type: "array", 
              items: { type: "string" } 
            },
          },
          required: [
            "type",
            "userId",
            "quality",
            "costing",
            "experince", 
            "likes",
            "dislikes",
            "timelineMeeetings",
          ],
        } as const),
      },
      required: ["data"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          message: { type: "string" },
          reviewId: { type: "number" },
          isPending: { type: "boolean" },
        },
      } as const),
      400: jsonApi.object({
        properties: {
          errors: { 
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                detail: { type: "string" },
              },
            },
          },
        },
        required: ["errors"],
      } as const),
      404: jsonApi.object({
        properties: {
          errors: { 
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                detail: { type: "string" },
              },
            },
          },
        },
        required: ["errors"],
      } as const),
      500: jsonApi.object({
        properties: {
          errors: { 
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                detail: { type: "string" },
              },
            },
          },
        },
        required: ["errors"],
      } as const),
            409: jsonApi.object({
        properties: {
          errors: { 
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                detail: { type: "string" },
              },
            },
          },
        },
        required: ["errors"],
      } as const)
    },
  };
}