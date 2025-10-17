import { EntityManager } from "typeorm";
import { Milestone, MILESTONE_STATE } from "../../database/entity/Milestone";
import { Job } from "../../database/entity/Job";
import {
  PaymentAndDispute,
  PAYMENT_AND_DISPUTE_STATE,
} from "../../database/entity/PaymentAndDispute";

// Add missing enums and types
export enum DISPUTE_STATUS {
  PENDING = "pending",
  IN_PROGRESS = "in_progress",
  RESOLVED = "resolved",
  ESCALATED = "escalated",
}

export enum DISPUTE_TYPE {
  PAYMENT = "payment",
  QUALITY = "quality",
  TIMELINE = "timeline",
  SCOPE = "scope",
  OTHER = "other",
}

// Helper functions
function formatCurrency(amount: number, currency?: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(amount);
}

function formatDate(date: Date | string): string {
  if (!date) return "N/A";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function determineMarket(areaLocation?: string, country?: string): string {
  if (country) return country;
  if (areaLocation) return areaLocation;
  return "Global";
}

function getCountryName(countryObj?: object): string | undefined {
  if (!countryObj) return undefined;
  // Since country is stored as JSON object, extract the name
  // Adjust this based on your country object structure
  return (
    (countryObj as any)?.name ||
    (countryObj as any)?.label ||
    String(countryObj)
  );
}

function calculateResponseStatus(
  milestone: Milestone,
  party: "initiator" | "contractor"
): string {
  // Basic implementation - you can enhance this based on your business logic
  if (!milestone.paymentAndDispute) return "no_dispute";

  const createdAt = milestone.paymentAndDispute.createdAt;
  const hoursSinceCreated =
    (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);

  if (hoursSinceCreated > 48) return "overdue";
  if (hoursSinceCreated > 24) return "pending";
  return "responded";
}

function shouldShowPresolve360(milestone: Milestone): boolean {
  // Logic to determine if Presolve360 should be shown
  return (
    milestone.paymentAndDispute?.state === PAYMENT_AND_DISPUTE_STATE.DISPUTED
  );
}

function calculateDisputePriority(
  milestone: Milestone
): "high" | "medium" | "low" {
  if (!milestone.paymentAndDispute) return "low";

  const amount = parseFloat(milestone.amount || "0");
  const hoursSinceDispute =
    (Date.now() - new Date(milestone.paymentAndDispute.createdAt).getTime()) /
    (1000 * 60 * 60);

  if (amount > 5000 || hoursSinceDispute > 72) return "high";
  if (amount > 1000 || hoursSinceDispute > 24) return "medium";
  return "low";
}

export async function getFormattedDisputeData_MilestoneFocus(
  entityManager: EntityManager,
  page: number,
  pageSize: number,
  search?: string,
  status?: string,
  disputeType?: string
) {
  const queryBuilder = entityManager
    .getRepository(Milestone)
    .createQueryBuilder("milestone")
    .leftJoinAndSelect("milestone.job", "job")
    .leftJoinAndSelect("job.author", "author")
    .leftJoinAndSelect("milestone.contractor", "contractor")
    .leftJoinAndSelect("milestone.paymentAndDispute", "paymentAndDispute")
    .where("milestone.state = :disputedState", {
      disputedState: MILESTONE_STATE.DISPUTED,
    })
    .orderBy("job.title", "ASC")
    .addOrderBy("milestone.createdAt", "DESC");

  console.log(queryBuilder, "Builder");

  // Apply filters
  if (search) {
    queryBuilder.andWhere(
      "(job.title ILIKE :search OR author.firstName ILIKE :search OR author.lastName ILIKE :search OR contractor.firstName ILIKE :search OR contractor.lastName ILIKE :search OR milestone.title ILIKE :search)",
      { search: `%${search}%` }
    );
  }

  if (status && status !== "all") {
    queryBuilder.andWhere("paymentAndDispute.state = :status", { status });
  }

  // Add dispute type filter based on sourceOfQuery content
  if (disputeType && disputeType !== "all") {
    queryBuilder.andWhere("paymentAndDispute.sourceOfQuery ILIKE :disputeType", { 
      disputeType: `%${disputeType}%` 
    });
  }

  const [milestones, total] = await queryBuilder
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  // Helper function to extract address from user's city/country JSON
  const extractUserAddress = (user: any): string => {
    if (!user) return "";
    
    let address = "";
    
    // Extract city name
    if (user.city) {
      const cityName = typeof user.city === 'object' 
        ? user.city?.name || user.city?.label || ""
        : String(user.city);
      address += cityName;
    }
    
    // Extract country name
    if (user.country) {
      const countryName = typeof user.country === 'object'
        ? user.country?.name || user.country?.label || ""
        : String(user.country);
      if (address && countryName) address += ", ";
      address += countryName;
    }
    
    return address;
  };

  // Helper function to calculate arbitration fees
  const calculateArbitrationFees = (amount: string, currency?: string): string => {
    const numAmount = parseFloat(amount || "0");
    let feeAmount = Math.max(50, Math.min(500, numAmount * 0.05));
    return formatCurrency(feeAmount, currency);
  };

  // Helper function to determine dispute type from source
  const determineDisputeType = (sourceOfQuery?: string): string => {
    if (!sourceOfQuery) return DISPUTE_TYPE.OTHER;
    
    const source = sourceOfQuery.toLowerCase();
    if (source.includes('payment') || source.includes('refund') || source.includes('money')) {
      return DISPUTE_TYPE.PAYMENT;
    }
    if (source.includes('quality') || source.includes('standard') || source.includes('work')) {
      return DISPUTE_TYPE.QUALITY;
    }
    if (source.includes('timeline') || source.includes('delay') || source.includes('deadline')) {
      return DISPUTE_TYPE.TIMELINE;
    }
    if (source.includes('scope') || source.includes('requirement') || source.includes('specification')) {
      return DISPUTE_TYPE.SCOPE;
    }
    return DISPUTE_TYPE.OTHER;
  };

  // Helper function to determine dispute status
  const determineDisputeStatus = (milestone: Milestone): string => {
    if (!milestone.paymentAndDispute) return DISPUTE_STATUS.PENDING;
    
    const disputeState = milestone.paymentAndDispute.state;
    const hasResolutionOptions = milestone.paymentAndDispute.resolutionOptions;
    const hasRectificationProcedure = milestone.paymentAndDispute.rectificationProcedureAgreed;
    
    if (disputeState === PAYMENT_AND_DISPUTE_STATE.COMPLETED) {
      return DISPUTE_STATUS.RESOLVED;
    }
    
    if (hasResolutionOptions && hasRectificationProcedure) {
      return DISPUTE_STATUS.IN_PROGRESS;
    }
    
    // Check if it's been more than 7 days without resolution
    const disputeCreated = milestone.paymentAndDispute.createdAt;
    const daysSinceCreated = Math.floor((Date.now() - disputeCreated.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSinceCreated > 7) {
      return DISPUTE_STATUS.ESCALATED;
    }
    
    return DISPUTE_STATUS.PENDING;
  };

  return {
    data: await Promise.all(
      milestones.map(async (milestone) => ({
        id: milestone.id,
        milestoneId: milestone.id,
        jobId: milestone.jobId,

        // Existing fields
        job: milestone.job?.title || "N/A",
        milestoneTitle: milestone.title,
        milestoneNumber: `Milestone ${getMilestoneSequence(milestone)}`,
        initiator: milestone.job?.author
          ? `${milestone.job.author.firstName} ${
              milestone.job.author.lastName || ""
            }`.trim()
          : "N/A",
        category: milestone.job?.jobsToBeDone || "General",
        totalJobValue: formatCurrency(
          parseFloat(milestone.job?.budget || "0"),
          milestone.job?.currency
        ),
        milestoneEscrow: formatCurrency(
          parseFloat(milestone.amount || "0"),
          milestone.currency
        ),
        startDate: formatDate(milestone.createdAt),
        finishDate: milestone.dueDate ? formatDate(milestone.dueDate) : "TBD",
        market: determineMarket(
          milestone.job?.areaLocation,
          getCountryName(milestone.job?.country)
        ),
        paymentRequestDate: milestone.paymentAndDispute?.createdAt
          ? formatDate(milestone.paymentAndDispute.createdAt)
          : formatDate(milestone.createdAt),
        initiatorDispute:
          milestone.paymentAndDispute?.state ||
          PAYMENT_AND_DISPUTE_STATE.DISPUTED,
        disputeReason:
          milestone.paymentAndDispute?.sourceOfQuery || "No reason provided",
        responseToInitiator: calculateResponseStatus(milestone, "initiator"),
        responseToOtherParty: calculateResponseStatus(milestone, "contractor"),
        presolve360: shouldShowPresolve360(milestone),
        isPartOfMultipleMilestoneDispute: await checkIfJobHasMultipleDisputes(
          entityManager,
          milestone.jobId
        ),
        priority: calculateDisputePriority(milestone),
        hasDeliveredReports:
          milestone.paymentAndDispute?.hasDeliveredReportsAndCertifications,
        satisfiedWithMilestone:
          milestone.paymentAndDispute?.satisfiedWithMilestone,
        resolutionOptions: milestone.paymentAndDispute?.resolutionOptions,

        // UPDATED: Enhanced dispute information
        disputeType: determineDisputeType(milestone.paymentAndDispute?.sourceOfQuery),
        disputeStatus: determineDisputeStatus(milestone),
        
        // NEW: Complete dispute details from raised query
        disputeDetails: {
          // Core dispute information
          sourceOfQuery: milestone.paymentAndDispute?.sourceOfQuery || null,
          resolutionOptions: milestone.paymentAndDispute?.resolutionOptions || null,
          optionsDiscussed: milestone.paymentAndDispute?.optionsDiscussed || null,
          compromiseAreas: milestone.paymentAndDispute?.compromiseAreas || null,
          nonCompromisableItems: milestone.paymentAndDispute?.nonCompromisableItems || null,
          rectificationProcedureAgreed: milestone.paymentAndDispute?.rectificationProcedureAgreed || null,
          anyUnmovableDeadlines: milestone.paymentAndDispute?.anyUnmovableDeadlines || null,
          statement: milestone.paymentAndDispute?.statement || null,
          documents: milestone.paymentAndDispute?.documents || [],
          
          // Timestamps
          disputeCreatedAt: milestone.paymentAndDispute?.createdAt || null,
          disputeUpdatedAt: milestone.paymentAndDispute?.updatedAt || null,
          
          // Status information
          disputeState: milestone.paymentAndDispute?.state || null,
          disputeId: milestone.paymentAndDispute?.id || null,
          
          // Additional context
          hasActiveDispute: !!milestone.paymentAndDispute,
          daysSinceDispute: milestone.paymentAndDispute?.createdAt 
            ? Math.floor((Date.now() - milestone.paymentAndDispute.createdAt.getTime()) / (1000 * 60 * 60 * 24))
            : 0,
        },

        // UPDATED: Enhanced Presolv360 Email Template Data
        presolv360EmailData: {
          // Dispute Reference
          disputeReferenceNumber: milestone.paymentAndDispute?.id || milestone.id,
          
          // Claimant Information (Job Author)
          claimant: {
            name: milestone.job?.author
              ? `${milestone.job.author.firstName} ${milestone.job.author.lastName || ""}`.trim()
              : "Not provided",
            address: milestone.job?.author ? extractUserAddress(milestone.job.author) : "",
            email: milestone.job?.author?.email || "",
            mobile: milestone.job?.author?.phoneNumber || "",
            userId: milestone.job?.author?.id || null,
          },
          
          // Respondent Information (Contractor)
          respondent: {
            name: milestone.contractor
              ? `${milestone.contractor.firstName} ${milestone.contractor.lastName || ""}`.trim()
              : "Not provided",
            address: extractUserAddress(milestone.contractor),
            email: milestone.contractor?.email || "",
            mobile: milestone.contractor?.phoneNumber || "",
            userId: milestone.contractor?.id || null,
          },
          
          // Financial Information
          claimAmount: {
            raw: milestone.amount,
            formatted: formatCurrency(parseFloat(milestone.amount || "0"), milestone.currency),
            currency: milestone.currency || "USD"
          },
          
          // Calculated arbitration fees
          arbitrationFees: {
            formatted: calculateArbitrationFees(milestone.amount, milestone.currency),
            calculation: "5% of claim amount (min $50, max $500)"
          },
          
          // UPDATED: Enhanced dispute details using raised query information
          disputeInformation: {
            // Primary dispute details
            claimDescription: milestone.paymentAndDispute?.sourceOfQuery || "No reason provided",
            reliefSought: milestone.paymentAndDispute?.resolutionOptions || 
              `Payment release of ${formatCurrency(parseFloat(milestone.amount || "0"), milestone.currency)} for milestone: ${milestone.title}`,
            detailedStatement: milestone.paymentAndDispute?.statement || "No detailed statement provided",
            
            // Negotiation details
            optionsDiscussed: milestone.paymentAndDispute?.optionsDiscussed || "No options discussed",
            compromiseAreas: milestone.paymentAndDispute?.compromiseAreas || "No compromise areas identified",
            nonCompromisableItems: milestone.paymentAndDispute?.nonCompromisableItems || "No non-compromisable items specified",
            rectificationProcedure: milestone.paymentAndDispute?.rectificationProcedureAgreed || "No rectification procedure agreed",
            unmovableDeadlines: milestone.paymentAndDispute?.anyUnmovableDeadlines || "No unmovable deadlines specified",
            
            // Classification
            disputeType: determineDisputeType(milestone.paymentAndDispute?.sourceOfQuery),
            disputeStatus: determineDisputeStatus(milestone),
            priority: calculateDisputePriority(milestone),
          },
          
          // Job and Milestone Context
          jobContext: {
            jobTitle: milestone.job?.title || "N/A",
            jobBudget: milestone.job?.budget,
            jobCategory: milestone.job?.jobsToBeDone,
            jobLocation: milestone.job?.areaLocation,
            milestoneTitle: milestone.title,
            milestoneDueDate: milestone.dueDate,
            milestoneDescription: milestone.description
          },
          
          // UPDATED: Enhanced documents section
          supportingDocuments: {
            disputeDocuments: milestone.paymentAndDispute?.documents || [],
            milestoneDocuments: milestone.documents || [],
            jobDocuments: milestone.job?.documents || [],
            allDocuments: [
              ...(milestone.job?.documents || []),
              ...(milestone.documents || []),
              ...(milestone.paymentAndDispute?.documents || [])
            ].filter(Boolean),
          },
          
          // Timeline Information
          timeline: {
            jobCreated: milestone.job?.createdAt,
            milestoneCreated: milestone.createdAt,
            disputeCreated: milestone.paymentAndDispute?.createdAt,
            lastUpdated: milestone.paymentAndDispute?.updatedAt || milestone.updatedAt,
            daysSinceDispute: milestone.paymentAndDispute?.createdAt 
              ? Math.floor((Date.now() - milestone.paymentAndDispute.createdAt.getTime()) / (1000 * 60 * 60 * 24))
              : 0,
          },
          
          // Payment Information
          paymentDetails: {
            serviceFees: milestone.serviceFees,
            platformFees: milestone.platformFees,
            totalAmount: milestone.totalAmount,
            paymentStatus: milestone.paymentStatus,
            paymentId: milestone.paymentId,
            paymentMethodProvider: milestone.paymentMethodProvider
          },
          
          // NEW: Summary for quick reference
          disputeSummary: {
            hasCompleteDisputeInfo: !!(milestone.paymentAndDispute?.sourceOfQuery && 
                                      milestone.paymentAndDispute?.resolutionOptions && 
                                      milestone.paymentAndDispute?.statement),
            totalDocuments: [
              ...(milestone.job?.documents || []),
              ...(milestone.documents || []),
              ...(milestone.paymentAndDispute?.documents || [])
            ].filter(Boolean).length,
            isHighPriority: calculateDisputePriority(milestone) === 'high',
            requiresEscalation: determineDisputeStatus(milestone) === DISPUTE_STATUS.ESCALATED,
          }
        }
      }))
    ),
    meta: {
      page,
      totalPages: Math.ceil(total / pageSize),
      totalRecords: total,
      // NEW: Additional metadata for dispute overview
      disputeStats: {
        totalDisputes: total,
        disputesByType: await getDisputeTypeStats(entityManager, milestones),
        disputesByStatus: await getDisputeStatusStats(entityManager, milestones),
      }
    },
  };
}

// Helper function to get dispute type statistics
async function getDisputeTypeStats(entityManager: EntityManager, milestones: Milestone[]) {
  const stats = {
    [DISPUTE_TYPE.PAYMENT]: 0,
    [DISPUTE_TYPE.QUALITY]: 0,
    [DISPUTE_TYPE.TIMELINE]: 0,
    [DISPUTE_TYPE.SCOPE]: 0,
    [DISPUTE_TYPE.OTHER]: 0,
  };

  milestones.forEach(milestone => {
    const disputeType = determineDisputeType(milestone.paymentAndDispute?.sourceOfQuery);
    stats[disputeType as keyof typeof stats]++;
  });

  return stats;
}

// Helper function to get dispute status statistics
async function getDisputeStatusStats(entityManager: EntityManager, milestones: Milestone[]) {
  const stats = {
    [DISPUTE_STATUS.PENDING]: 0,
    [DISPUTE_STATUS.IN_PROGRESS]: 0,
    [DISPUTE_STATUS.RESOLVED]: 0,
    [DISPUTE_STATUS.ESCALATED]: 0,
  };

  milestones.forEach(milestone => {
    const disputeStatus = determineDisputeStatus(milestone);
    stats[disputeStatus as keyof typeof stats]++;
  });

  return stats;
}

// Helper function to determine dispute type from source (moved outside main function)
function determineDisputeType(sourceOfQuery?: string): string {
  if (!sourceOfQuery) return DISPUTE_TYPE.OTHER;
  
  const source = sourceOfQuery.toLowerCase();
  if (source.includes('payment') || source.includes('refund') || source.includes('money')) {
    return DISPUTE_TYPE.PAYMENT;
  }
  if (source.includes('quality') || source.includes('standard') || source.includes('work')) {
    return DISPUTE_TYPE.QUALITY;
  }
  if (source.includes('timeline') || source.includes('delay') || source.includes('deadline')) {
    return DISPUTE_TYPE.TIMELINE;
  }
  if (source.includes('scope') || source.includes('requirement') || source.includes('specification')) {
    return DISPUTE_TYPE.SCOPE;
  }
  return DISPUTE_TYPE.OTHER;
}

// Helper function to determine dispute status (moved outside main function)
function determineDisputeStatus(milestone: Milestone): string {
  if (!milestone.paymentAndDispute) return DISPUTE_STATUS.PENDING;
  
  const disputeState = milestone.paymentAndDispute.state;
  const hasResolutionOptions = milestone.paymentAndDispute.resolutionOptions;
  const hasRectificationProcedure = milestone.paymentAndDispute.rectificationProcedureAgreed;
  
  if (disputeState === PAYMENT_AND_DISPUTE_STATE.COMPLETED) {
    return DISPUTE_STATUS.RESOLVED;
  }
  
  if (hasResolutionOptions && hasRectificationProcedure) {
    return DISPUTE_STATUS.IN_PROGRESS;
  }
  
  // Check if it's been more than 7 days without resolution
  const disputeCreated = milestone.paymentAndDispute.createdAt;
  const daysSinceCreated = Math.floor((Date.now() - disputeCreated.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysSinceCreated > 7) {
    return DISPUTE_STATUS.ESCALATED;
  }
  
  return DISPUTE_STATUS.PENDING;
}
// SOLUTION 2: Job-Focused Approach (Fixed)
export async function getFormattedDisputeData_JobFocus(
  entityManager: EntityManager,
  page: number,
  pageSize: number,
  search?: string,
  status?: string,
  disputeType?: string
) {
  // Get jobs that have disputed milestones
  const jobQuery = entityManager
    .getRepository(Job)
    .createQueryBuilder("job")
    .leftJoinAndSelect("job.author", "author")
    .innerJoin("job.milestones", "milestone")
    .innerJoin("milestone.paymentAndDispute", "paymentAndDispute")
    .where("milestone.state = :disputedState", {
      disputedState: MILESTONE_STATE.DISPUTED,
    })
    .andWhere("paymentAndDispute.state = :disputeState", {
      disputeState: PAYMENT_AND_DISPUTE_STATE.DISPUTED,
    })
    .groupBy("job.id")
    .addGroupBy("author.id")
    .orderBy("job.title", "ASC");

  // Apply search
  if (search) {
    jobQuery.andWhere(
      "(job.title ILIKE :search OR author.firstName ILIKE :search OR author.lastName ILIKE :search)",
      { search: `%${search}%` }
    );
  }

  if (status && status !== "all") {
    jobQuery.andWhere("paymentAndDispute.state = :status", { status });
  }

  const [jobs, total] = await jobQuery
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  // For each job, get its disputed milestones
  const jobsWithDisputes = await Promise.all(
    jobs.map(async (job) => {
      const disputedMilestones = await entityManager
        .getRepository(Milestone)
        .find({
          where: {
            jobId: job.id,
            state: MILESTONE_STATE.DISPUTED,
          },
          relations: ["contractor", "paymentAndDispute"],
          order: { createdAt: "DESC" },
        });

      const totalDisputedAmount = disputedMilestones.reduce(
        (sum, m) => sum + parseFloat(m.amount || "0"),
        0
      );

      const highestPriorityDispute = disputedMilestones.sort((a, b) => {
        const priorities = { high: 3, medium: 2, low: 1 };
        return (
          priorities[calculateDisputePriority(b)] -
          priorities[calculateDisputePriority(a)]
        );
      })[0];

      return {
        id: job.id,
        jobId: job.id,

        // Job info
        job: job.title,
        initiator: job.author
          ? `${job.author.firstName} ${job.author.lastName || ""}`.trim()
          : "N/A",
        category: job.jobsToBeDone || "General",

        // Financial - aggregated
        totalJobValue: formatCurrency(
          parseFloat(job.budget || "0"),
          job.currency
        ),
        milestoneEscrow: formatCurrency(totalDisputedAmount, job.currency),
        disputedMilestonesCount: disputedMilestones.length,

        // Dates
        startDate: formatDate(job.createdAt),
        finishDate: "Multiple", // Since multiple milestones

        market: determineMarket(job.areaLocation, getCountryName(job.country)),
        paymentRequestDate: formatDate(
          highestPriorityDispute?.paymentAndDispute?.createdAt || job.createdAt
        ),

        // Dispute info - summary
        initiatorDispute: getJobDisputeSummary(
          disputedMilestones,
          job.authorId
        ),

        // Communication - aggregated
        responseToInitiator: getAggregatedResponseStatus(
          disputedMilestones,
          "initiator"
        ),
        responseToOtherParty: getAggregatedResponseStatus(
          disputedMilestones,
          "contractor"
        ),
        presolve360: disputedMilestones.some((m) => shouldShowPresolve360(m)),

        // Additional context
        disputedMilestones: disputedMilestones.map((m) => ({
          id: m.id,
          title: m.title,
          amount: formatCurrency(parseFloat(m.amount || "0"), m.currency),
          status:
            m.paymentAndDispute?.state || PAYMENT_AND_DISPUTE_STATE.DISPUTED,
          priority: calculateDisputePriority(m),
        })),

        highestPriority: calculateDisputePriority(highestPriorityDispute),
      };
    })
  );

  return {
    data: jobsWithDisputes,
    meta: {
      page,
      totalPages: Math.ceil(total / pageSize),
      totalRecords: total,
    },
  };
}

// SOLUTION 3: Hybrid Approach (Fixed)
// export async function getFormattedDisputeData_Hybrid(
//   entityManager: EntityManager,
//   page: number,
//   pageSize: number,
//   search?: string,
//   status?: string,
//   disputeType?: string,
//   expandedJobIds?: string[]
// ) {
//   // Get job-level data
//   const jobData = await getFormattedDisputeData_JobFocus(
//     entityManager,
//     page,
//     pageSize,
//     search,
//     status,
//     disputeType
//   );

//   // For expanded jobs, get milestone details
//   const expandedData = await Promise.all(
//     jobData.data.map(async (jobRow) => {
//       if (!expandedJobIds?.includes(jobRow.jobId)) {
//         return {
//           ...jobRow,
//           type: "job",
//           milestones: [],
//         };
//       }

//       // Get milestone details for expanded job
//       const milestones = await entityManager.getRepository(Milestone).find({
//         where: {
//           jobId: jobRow.jobId,
//           state: MILESTONE_STATE.DISPUTED,
//         },
//         relations: ["job", "job.author", "contractor", "paymentAndDispute"],
//         order: { createdAt: "DESC" },
//       });

//       const jobMilestones = milestones.map((m) => ({
//         id: m.id,
//         milestoneId: m.id,
//         jobId: m.jobId,
//         job: m.job?.title || "N/A",
//         milestoneTitle: m.title,
//         milestoneNumber: `Milestone ${getMilestoneSequence(m)}`,
//         initiator: m.job?.author
//           ? `${m.job.author.firstName} ${m.job.author.lastName || ""}`.trim()
//           : "N/A",
//         category: m.job?.jobsToBeDone || "General",
//         totalJobValue: formatCurrency(
//           parseFloat(m.job?.budget || "0"),
//           m.job?.currency
//         ),
//         milestoneEscrow: formatCurrency(
//           parseFloat(m.amount || "0"),
//           m.currency
//         ),
//         startDate: formatDate(m.createdAt),
//         finishDate: m.dueDate ? formatDate(m.dueDate) : "TBD",
//         market: determineMarket(
//           m.job?.areaLocation,
//           getCountryName(m.job?.country)
//         ),
//         paymentRequestDate: m.paymentAndDispute?.createdAt
//           ? formatDate(m.paymentAndDispute.createdAt)
//           : formatDate(m.createdAt),
//         initiatorDispute:
//           m.paymentAndDispute?.state || PAYMENT_AND_DISPUTE_STATE.DISPUTED,
//         disputeReason:
//           m.paymentAndDispute?.sourceOfQuery || "No reason provided",
//         responseToInitiator: calculateResponseStatus(m, "initiator"),
//         responseToOtherParty: calculateResponseStatus(m, "contractor"),
//         presolve360: shouldShowPresolve360(m),
//         priority: calculateDisputePriority(m),
//         type: "milestone",
//         parentJobId: jobRow.jobId,
//       }));

//       return {
//         ...jobRow,
//         type: "job",
//         isExpanded: true,
//         milestones: jobMilestones,
//       };
//     })
//   );

//   // Flatten the data for table display
//   const flattenedData = expandedData.reduce((acc, jobRow) => {
//     acc.push(jobRow);
//     if (jobRow?.isExpanded && jobRow.milestones.length > 0) {
//       acc.push(...jobRow.milestones);
//     }
//     return acc;
//   }, []);

//   return {
//     data: flattenedData,
//     meta: jobData.meta,
//   };
// }

// Helper Functions (Fixed)
async function checkIfJobHasMultipleDisputes(
  entityManager: EntityManager,
  jobId: string
): Promise<boolean> {
  const count = await entityManager.getRepository(Milestone).count({
    where: {
      jobId,
      state: MILESTONE_STATE.DISPUTED,
    },
  });
  return count > 1;
}

function getMilestoneSequence(milestone: Milestone): string {
  // Basic implementation - you might want to enhance this
  return milestone.title || "1";
}

function getJobDisputeSummary(
  milestones: Milestone[],
  authorId: number
): string {
  const statuses = milestones
    .map((m) => m.paymentAndDispute?.state)
    .filter(Boolean);

  if (statuses.length === 0) return null;

  const statusCounts = statuses.reduce((acc, status) => {
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(statusCounts)
    .map(([status, count]) => `${count} ${status}`)
    .join(", ");
}

function getAggregatedResponseStatus(
  milestones: Milestone[],
  party: "initiator" | "contractor"
): string {
  const statuses = milestones.map((m) => calculateResponseStatus(m, party));

  if (statuses.includes("overdue")) return "overdue";
  if (statuses.includes("pending")) return "pending";
  if (statuses.every((s) => s === "responded")) return "responded";

  return "mixed";
}
