import { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { User } from "../../../database/entity/User";

export { registerGetReviewStatusController };

// Define contractor types - matching your User entity enum
const CONTRACTOR_USER_TYPES = [
  "contractor",
  "specialist",
  "Professionals",
  "Contracting Companies",
];

function isContractorType(userType: string): boolean {
  return CONTRACTOR_USER_TYPES.includes(userType);
}

interface QueryParams {
  jobIds?: string;
}

interface RouteParams {
  userId: string;
}

interface ReviewStatus {
  jobId: string;
  hasClientReviewed: boolean;
  hasContractorReviewed: boolean;
  currentUserHasReviewed: boolean;
  currentUserCanReview: boolean;
}

function registerGetReviewStatusController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/users/:userId/review-status",
      schema: getReviewStatusSchema(),
      handler: async (
        req: { params: RouteParams; query: QueryParams },
        reply
      ) => {
        const { userId } = req.params;
        const { jobIds } = req.query;

        try {
          // Get user details to determine user type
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

          console.log(
            `🔍 Checking review status for user ${userId} (${user.email})`
          );
          console.log(`🔍 User type: ${user.userType}`);
          console.log(`🔍 Job IDs: ${jobIds}`);

          console.log(typeof jobIds, "ss");

          // Parse jobIds (comma-separated string to array)
          const jobIdArray: string[] = jobIds
            ? jobIds
                .split(",")
                .map((id) => id.trim())
                .filter((id) => id.length > 0)
            : [];
          if (jobIdArray.length === 0) {
            return reply.status(400).send({
              errors: [
                {
                  title: "Invalid Job IDs",
                  detail: "At least one valid job ID is required.",
                },
              ],
            });
          }

          // Determine if user is contractor or client
          const userIsContractor = isContractorType(user.userType || "");
          console.log(`🔍 User is contractor: ${userIsContractor}`);

          // Build SQL query to check review status for multiple jobs
          const sqlQuery = `
  SELECT 
    r.job_id as jobId,
    r.review_type as reviewType,
    r.author_id as authorId,
    r.client_id as clientId,
    r.contractor_id as contractorId
  FROM ratings r
  WHERE r.job_id IN (${jobIdArray.map(() => "?").join(",")})
`;

          const queryParams = [...jobIdArray];

          console.log("🔍 Executing SQL query:", sqlQuery);
          console.log("🔍 Query params:", queryParams);

          const rawResults = await entityManager.query(sqlQuery, queryParams);
          console.log(`🔍 Found ${rawResults.length} existing reviews`);

          // Process results to determine review status for each job
          const reviewStatusByJob = {};

          // Initialize all jobs with no reviews
          jobIdArray.forEach((jobId) => {
            reviewStatusByJob[jobId] = {
              jobId: jobId,
              hasClientReviewed: false,
              hasContractorReviewed: false,
              currentUserHasReviewed: false,
              currentUserCanReview: true, // Will be determined based on job participation
            };
          });

          // Process existing reviews
          rawResults.forEach((review: any) => {
            const jobId = review.jobId;
            const reviewType = review.reviewType;
            const authorId = review.authorId;

            if (!reviewStatusByJob[jobId]) {
              reviewStatusByJob[jobId] = {
                jobId: jobId,
                hasClientReviewed: false,
                hasContractorReviewed: false,
                currentUserHasReviewed: false,
                currentUserCanReview: true,
              };
            }

            // Track review types
            if (reviewType === "client_reviewing_contractor") {
              reviewStatusByJob[jobId].hasClientReviewed = true;
            } else if (reviewType === "contractor_reviewing_client") {
              reviewStatusByJob[jobId].hasContractorReviewed = true;
            }

            // Check if current user has already reviewed
            if (authorId === Number(userId)) {
              reviewStatusByJob[jobId].currentUserHasReviewed = true;
            }
          });

          // Additional query to check if user is eligible to review each job
          // This checks if user participated in the job
          const eligibilityQuery = `
  SELECT 
    j.id as jobId,
    j.author_id as authorId,
    j.contractor_id as contractorId,
    jc.contractor_id as jobContractorId
  FROM jobs j
  LEFT JOIN job_contractors jc ON j.id = jc.job_id
  WHERE j.id IN (${jobIdArray.map(() => "?").join(",")})
    AND j.state = 'completed'
    AND (
      j.author_id = ? 
      OR j.contractor_id = ? 
      OR jc.contractor_id = ?
    )
`;

          const eligibilityParams = [
            ...jobIdArray,
            Number(userId),
            Number(userId),
            Number(userId),
          ];

          const eligibilityResults = await entityManager.query(
            eligibilityQuery,
            eligibilityParams
          );

          console.log(
            `🔍 Found ${eligibilityResults.length} jobs user is eligible to review`
          );

          // Update eligibility status
          const eligibleJobIds = new Set(
            eligibilityResults.map((r) => r.jobId)
          );

          Object.keys(reviewStatusByJob).forEach((jobId) => {
            if (!eligibleJobIds.has(jobId)) {
              reviewStatusByJob[jobId].currentUserCanReview = false;
            }
          });

          // Convert to array format for response
          const reviewStatusArray: ReviewStatus[] =
            Object.values(reviewStatusByJob);

          console.log("🔍 Final review status:", reviewStatusArray);

          return reply.status(200).send({
            data: reviewStatusArray,
            meta: {
              userId: Number(userId),
              userType: user.userType,
              userIsContractor: userIsContractor,
              totalJobs: jobIdArray.length,
              eligibleJobs: eligibleJobIds.size,
            },
          });
        } catch (error) {
          console.error("🔍 Error checking review status:", error);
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

function getReviewStatusSchema() {
  return {
    description: "Check review status for specific jobs and user",
    summary:
      "Get review status information for multiple jobs and a specific user",
    tags: ["reviews"],
    params: jsonApi.object({
      properties: {
        userId: {
          type: "number",
          description: "ID of the user to check review status for",
        },
      },
      required: ["userId"],
    }),
    querystring: jsonApi.object({
      properties: {
        jobIds: {
          type: "string",
          description:
            "Comma-separated list of job IDs to check review status for (e.g., '1,2,3')",
        },
      },
      required: ["jobIds"],
    }),
    response: {
      200: {
        description: "Review status checked successfully",
        ...jsonApi.object({
          properties: {
            data: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  jobId: { type: "string" },
                  hasClientReviewed: { type: "boolean" },
                  hasContractorReviewed: { type: "boolean" },
                  currentUserHasReviewed: { type: "boolean" },
                  currentUserCanReview: { type: "boolean" },
                },
                required: [
                  "jobId",
                  "hasClientReviewed",
                  "hasContractorReviewed",
                  "currentUserHasReviewed",
                  "currentUserCanReview",
                ],
              },
            },
            meta: {
              type: "object",
              properties: {
                userId: { type: "number" },
                userType: { type: "string" },
                userIsContractor: { type: "boolean" },
                totalJobs: { type: "number" },
                eligibleJobs: { type: "number" },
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
