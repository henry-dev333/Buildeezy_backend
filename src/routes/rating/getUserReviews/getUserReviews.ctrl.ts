import { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { Rating } from "../../../database/entity/Rating";
import { User } from "../../../database/entity/User";
import {
  ContractorTempData,
  TEMP_CONTRACTOR_STATUS,
} from "../../../database/entity/ContractorTempData";
import { buildUserReviews } from "../../resources/UserResource";

export { registerGetUserReviewsController };

// Define contractor types - matching your User entity enum
const CONTRACTOR_USER_TYPES = [
  "contractor",
  "specialist", 
  "Professionals",
  "Contracting Companies"
];

function isContractorType(userType: string): boolean {
  return CONTRACTOR_USER_TYPES.includes(userType);
}

function registerGetUserReviewsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/users/:userId/reviews",
      schema: getUserReviewsSchema(),
      handler: async (req, reply) => {
        const { userId } = req.params;
        const { rating } = req.query;

        if (rating && (isNaN(rating) || rating < 1 || rating > 5)) {
          return reply.status(400).send({
            errors: [
              {
                title: "Invalid Rating Value",
                detail: "Rating must be a numeric value between 1 and 5.",
              },
            ],
          });
        }

        try {
          // Get user details first to check email and determine user type
          const user = await entityManager.findOne(User, {
            where: { id: Number(userId) },
          });

          if (!user) {
            return reply.status(404).send({
              errors: [
                {
                  title: "User Not Found",
                  detail: "User not found.",
                },
              ],
            });
          }

          console.log(`🔍 Fetching reviews for user ${userId} (${user.email})`);
          console.log(`🔍 User type: ${user.userType}`);

          // ONE-TIME LINKING LOGIC
          await linkPendingReviewsIfNeeded(entityManager, user);

          // Determine if user is contractor or client
          const userIsContractor = isContractorType(user.userType || '');
          console.log(`🔍 User is contractor: ${userIsContractor}`);

          // OPTIMIZED SQL QUERY - Now includes highlight field from Rating table directly
          let sqlQuery = `
            SELECT 
              r.id,
              r.quality,
              r.quality_reason as qualityReason,
              r.timeline_meeetings as timelineMeeetings,
              r.timeline_meeetings_reason as timelineMeeetingsReason,
              r.costing,
              r.costing_reason as costingReason,
              r.experince,
              r.experince_reason as experinceReason,
              r.likes,
              r.dislikes,
              r.highlight,
              r.start_date as startDate,
              r.end_date as endDate,
              r.cost,
              r.services,
              r.country,
              r.city,
              r.is_pending as isPending,
              r.custom_job_details as customJobDetails,
              r.custom_service_details as customServiceDetails,
              r.temp_contractor_email as tempContractorEmail,
              r.temp_contractor_first_name as tempContractorFirstName,
              r.temp_contractor_last_name as tempContractorLastName,
              r.created_at as createdAt,
              r.updated_at as updatedAt,
              r.contractor_id as contractorId,
              r.client_id as clientId,
              r.job_id as jobId,
              r.review_type as reviewType,
              r.author_id as authorId,
              r.target_id as targetId,
              
              -- Contractor information
              contractor.id as contractor_id,
              contractor.first_name as contractor_firstName,
              contractor.last_name as contractor_lastName,
              contractor.email as contractor_email,
              contractor.avatar as contractor_avatar,
              contractor.user_type as contractor_userType,
              
              -- Client information
              client.id as client_id,
              client.first_name as client_firstName,
              client.last_name as client_lastName,
              client.email as client_email,
              client.avatar as client_avatar,
              client.user_type as client_userType,
              
              -- Job information
              j.id as job_id,
              j.title as job_title
              
            FROM ratings r
            LEFT JOIN user contractor ON r.contractor_id = contractor.id
            LEFT JOIN user client ON r.client_id = client.id
            LEFT JOIN jobs j ON r.job_id = j.id
            WHERE `;

          let queryParams: any[] = [];

          if (userIsContractor) {
            // For contractors: get reviews where clients reviewed them
            console.log(`🔍 Fetching contractor reviews (clients reviewing contractor)`);
            sqlQuery += `(
              (r.contractor_id = ? AND r.review_type = 'client_reviewing_contractor') 
              OR 
              (r.contractor_id IS NULL AND r.temp_contractor_email = ? AND r.review_type = 'client_reviewing_contractor')
            )`;
            queryParams = [Number(userId), user.email];
          } else {
            // For clients: get reviews where contractors reviewed them
            console.log(`🔍 Fetching client reviews (contractors reviewing client)`);
            sqlQuery += `(r.client_id = ? AND r.review_type = 'contractor_reviewing_client')`;
            queryParams = [Number(userId)];
          }

          // Apply rating filter if provided
          if (rating) {
            sqlQuery += ` AND r.experince = ?`;
            queryParams.push(Number(rating));
          }

          // OPTIMIZED: Order by highlight first, then by creation date
          sqlQuery += ` ORDER BY r.highlight DESC, r.created_at DESC`;

          console.log("🔍 Executing SQL query:", sqlQuery);
          console.log("🔍 Query params:", queryParams);
          
          const rawResults = await entityManager.query(sqlQuery, queryParams);
          console.log(`🔍 Found ${rawResults.length} reviews from database`);

          // Debug first result
          if (rawResults.length > 0) {
            console.log("🔍 First raw result:", {
              id: rawResults[0].id,
              highlight: rawResults[0].highlight,
              reviewType: rawResults[0].reviewType,
              clientId: rawResults[0].clientId,
              client_firstName: rawResults[0].client_firstName,
              client_lastName: rawResults[0].client_lastName,
              contractorId: rawResults[0].contractorId,
              contractor_firstName: rawResults[0].contractor_firstName,
              contractor_lastName: rawResults[0].contractor_lastName,
            });
          }

          // Transform raw results to the exact format frontend expects
          const enhancedReviews = rawResults.map((row: any) => {
            // Parse JSON fields safely
            let services = null;
            let country = null;
            let city = null;

            try {
              services = row.services ? JSON.parse(row.services) : null;
            } catch (e) {
              services = row.services;
            }

            try {
              country = row.country ? JSON.parse(row.country) : null;
            } catch (e) {
              country = row.country;
            }

            try {
              city = row.city ? JSON.parse(row.city) : null;
            } catch (e) {
              city = row.city;
            }

            // Build the complete review object
            const transformedReview = {
              id: row.id,
              reviewType: row.reviewType || "client_reviewing_contractor",
              authorId: row.authorId,
              targetId: row.targetId,
              quality: row.quality,
              qualityReason: row.qualityReason,
              timelineMeeetings: row.timelineMeeetings,
              timelineMeeetingsReason: row.timelineMeeetingsReason,
              costing: row.costing,
              costingReason: row.costingReason,
              experince: row.experince,
              experinceReason: row.experinceReason,
              likes: row.likes,
              dislikes: row.dislikes,
              startDate: row.startDate,
              endDate: row.endDate,
              cost: row.cost,
              services: services,
              country: country,
              city: city,
              isPending: row.isPending,
              customJobDetails: row.customJobDetails,
              customServiceDetails: row.customServiceDetails,
              tempContractorEmail: row.tempContractorEmail,
              tempContractorFirstName: row.tempContractorFirstName,
              tempContractorLastName: row.tempContractorLastName,
              createdAt: row.createdAt,
              updatedAt: row.updatedAt,
              contractorId: row.contractorId,
              clientId: row.clientId,
              jobId: row.jobId,

              // OPTIMIZED: Use highlight field directly from Rating table
              highlight: Boolean(row.highlight),

              // Build ratings object for frontend compatibility
              ratings: {
                comQuality: row.quality || 0,
                comQualityReason: row.qualityReason || "",
                timeless: row.timelineMeeetings || 0,
                timelessReason: row.timelineMeeetingsReason || "",
                valueMoney: row.costing || 0,
                valueMoneyReason: row.costingReason || "",
                overallExperience: row.experince || 0,
                overallExperienceReason: row.experinceReason || "",
              },

              // Frontend compatibility fields
              like: row.likes,
              dislike: row.dislikes,

              // CONTRACTOR OBJECT
              contractor: row.contractorId
                ? {
                    id: row.contractor_id,
                    type: "user",
                    attributes: {
                      firstName: row.contractor_firstName || "",
                      lastName: row.contractor_lastName || "",
                      email: row.contractor_email || "",
                      avatar: row.contractor_avatar || null,
                      userType: row.contractor_userType || "",
                    },
                  }
                : row.tempContractorEmail
                ? {
                    id: Number(userId),
                    type: "user",
                    attributes: {
                      firstName: row.tempContractorFirstName || user.firstName || "",
                      lastName: row.tempContractorLastName || user.lastName || "",
                      email: row.tempContractorEmail || "",
                      avatar: user.avatar || null,
                      userType: user.userType || "",
                    },
                    _originallyExternalReview: true,
                    _wasPending: row.isPending,
                  }
                : null,

              // CLIENT OBJECT
              client: row.clientId ? {
                id: row.client_id || row.clientId,
                type: "user",
                attributes: {
                  firstName: row.client_firstName || "",
                  lastName: row.client_lastName || "",
                  email: row.client_email || "",
                  avatar: row.client_avatar || null,
                  userType: row.client_userType || "",
                },
              } : null,

              // JOB OBJECT
              job: row.jobId
                ? {
                    id: row.job_id,
                    title: row.job_title || "",
                    budget: null,
                    comments: null,
                  }
                : null,
            };

            return transformedReview;
          });

          // Calculate metadata
          const linkedReviews = enhancedReviews.filter(
            (review) => review.contractorId !== null
          );
          const externalReviews = enhancedReviews.filter(
            (review) =>
              review.contractorId === null && review.tempContractorEmail
          );
          const reviewsWithClientInfo = enhancedReviews.filter(
            (review) => review.client !== null
          );
          const reviewsWithContractorInfo = enhancedReviews.filter(
            (review) => review.contractor !== null
          );

          console.log("🔍 Final statistics:", {
            total: enhancedReviews.length,
            linkedReviews: linkedReviews.length,
            externalReviews: externalReviews.length,
            reviewsWithClientInfo: reviewsWithClientInfo.length,
            reviewsWithContractorInfo: reviewsWithContractorInfo.length,
            highlightedReviews: enhancedReviews.filter(r => r.highlight).length,
          });

          // Use buildUserReviews if needed, or return enhanced reviews directly
          const formattedReviews = buildUserReviews
            ? buildUserReviews(enhancedReviews)
            : enhancedReviews;

          return reply.status(200).send({
            data: formattedReviews,
            meta: {
              total: enhancedReviews.length,
              linkedReviews: linkedReviews.length,
              externalReviews: externalReviews.length,
              uniqueClients: [
                ...new Set(
                  enhancedReviews.map((r) => r.clientId).filter(Boolean)
                ),
              ].length,
              reviewsWithClientInfo: reviewsWithClientInfo.length,
              reviewsWithContractorInfo: reviewsWithContractorInfo.length,
            },
          });
        } catch (error) {
          console.error("🔍 Error fetching user reviews:", error);
          return reply.status(500).send({
            errors: [
              {
                title: "Internal Server Error",
                detail: error.message || "Internal server error.",
              },
            ],
          });
        }
      },
    });
  };
}

// Rest of your existing functions remain the same...
async function linkPendingReviewsIfNeeded(
  entityManager: EntityManager,
  user: User
): Promise<void> {
  try {
    const externalReviewsResult = await entityManager.query(
      `SELECT id, temp_contractor_email FROM ratings 
       WHERE temp_contractor_email = ? 
       AND contractor_id IS NULL`,
      [user.email]
    );

    if (externalReviewsResult.length === 0) {
      console.log(`🔍 [LINKING] No external reviews to link for ${user.email}`);
      return;
    }

    console.log(
      `🔍 [LINKING] Found ${externalReviewsResult.length} external reviews for user ${user.id} (${user.email})`
    );

    await entityManager.transaction(async (transactionManager) => {
      const updateResult = await transactionManager.query(
        `UPDATE ratings 
         SET contractor_id = ?, is_pending = 0 
         WHERE temp_contractor_email = ? 
         AND contractor_id IS NULL`,
        [user.id, user.email]
      );

      console.log(
        `🔍 [LINKING] Updated ${
          updateResult.affectedRows || updateResult.changedRows || 0
        } ratings`
      );

      await transactionManager.query(
        `UPDATE contractor_temp_data 
         SET status = ? 
         WHERE email = ? 
         AND status = ?`,
        [
          TEMP_CONTRACTOR_STATUS.COMPLETED,
          user.email,
          TEMP_CONTRACTOR_STATUS.PENDING,
        ]
      );
    });

    console.log(
      `🔍 [LINKING] Successfully processed external reviews for user ${user.id}`
    );
  } catch (error) {
    console.error(
      `🔍 [LINKING] Error linking external reviews for user ${user.id}:`,
      error
    );
  }
}

function getUserReviewsSchema() {
  return {
    description:
      "Fetch all reviews by user ID with complete client and contractor information.",
    summary:
      "Get reviews for a specific user ID with automatic external review linking by email.",
    tags: ["reviews"],
    params: jsonApi.object({
      properties: {
        userId: {
          type: "number",
          description: "ID of the user whose reviews you want to fetch",
        },
      },
      required: ["userId"],
    }),
    querystring: jsonApi.object({
      properties: {
        rating: {
          type: "number",
          minimum: 1,
          maximum: 5,
          description: "Filter reviews by a numeric rating (1-5)",
        },
      },
    }),
    response: {
      200: {
        description:
          "Reviews fetched successfully with complete client and contractor data.",
        ...jsonApi.object({
          properties: {
            data: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "number" },
                  quality: { type: "number" },
                  qualityReason: { type: "string" },
                  timelineMeeetings: { type: "number" },
                  timelineMeeetingsReason: { type: "string" },
                  costing: { type: "number" },
                  costingReason: { type: "string" },
                  experince: { type: "number" },
                  experinceReason: { type: "string" },
                  likes: { type: "string" },
                  dislikes: { type: "string" },
                  like: { type: "string" },
                  dislike: { type: "string" },
                  startDate: { type: "string" },
                  endDate: { type: "string" },
                  cost: { type: "string" },
                  services: { type: "array", items: { type: "string" } },
                  country: { type: "object" },
                  city: { type: "object" },
                  isPending: { type: "boolean" },
                  customJobDetails: { type: "string" },
                  customServiceDetails: { type: "string" },
                  contractor: {
                    type: "object",
                    nullable: true,
                  },
                  client: {
                    type: "object",
                    nullable: true,
                  },
                  job: {
                    type: "object",
                    nullable: true,
                  },
                  ratings: { type: "object" },
                  highlight: { type: "boolean" },
                  createdAt: { type: "string" },
                  updatedAt: { type: "string" },
                },
              },
            },
            meta: {
              type: "object",
              properties: {
                total: { type: "number" },
                linkedReviews: { type: "number" },
                externalReviews: { type: "number" },
                uniqueClients: { type: "number" },
                reviewsWithClientInfo: { type: "number" },
                reviewsWithContractorInfo: { type: "number" },
              },
            },
          },
          required: ["data"],
        } as const),
      },
      400: jsonApi.object({
        properties: {
          errors: { type: "array", items: { type: "object" } },
        },
        required: ["errors"],
      } as const),
      404: jsonApi.errorResponse("User not found."),
      500: jsonApi.errorResponse("Internal server error."),
    },
  };
}