import { EntityManager } from "typeorm";
import { Job, STATE } from "../../database/entity/Job";
import { User } from "../../database/entity/User";
import { Milestone } from "../../database/entity/Milestone";

export async function getFormattedEscrowData(
  entityManager: EntityManager,
  page: number,
  pageSize: number,
  search?: string,
  category?: string,
  status?: string
) {
  const queryBuilder = entityManager
    .getRepository(Job)
    .createQueryBuilder("job")
    .leftJoinAndSelect("job.author", "author") // Job initiator
    .leftJoinAndSelect("job.contractor", "contractor") // Assigned contractor
    .leftJoinAndSelect("job.milestones", "milestones")
    .orderBy("job.createdAt", "DESC");

  // Add search functionality
  if (search) {
    queryBuilder.where(
      "(job.title ILIKE :search OR author.firstName ILIKE :search OR author.lastName ILIKE :search)",
      { search: `%${search}%` }
    );
  }

  // Add category filter - using jobsToBeDone as category
  if (category && category !== "all") {
    if (search) {
      queryBuilder.andWhere("job.jobsToBeDone = :category", { category });
    } else {
      queryBuilder.where("job.jobsToBeDone = :category", { category });
    }
  }

  // Add status filter
  if (status && status !== "all") {
    const whereClause = search || category ? "andWhere" : "where";
    queryBuilder[whereClause]("job.state = :status", { status });
  }

  const [jobs, total] = await queryBuilder
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  const totalPages = Math.ceil(total / pageSize);

  return {
    data: jobs.map((job) => ({
      id: job.id,
      jobTitle: job.title,
      initiator: job.author
        ? `${job.author.firstName} ${job.author.lastName || ""}`.trim()
        : "N/A",
      initiatorId: job.authorId,
      category: job.jobsToBeDone || "General",
      totalValue: formatCurrency(parseFloat(job.budget || "0"), job.currency),
      milestoneCount: job.milestones?.length || 0,
      completedMilestones:
        job.milestones?.filter((m) => m.state === "completed").length || 0,
      finishDate: job.pinnedAt ? formatDate(job.pinnedAt) : null,
      market: determineMarket(job.areaLocation, job.country),
      paymentReleased: calculateReleasedPayment(job.milestones),
      releaseEscrow: job.state === STATE.COMPLETED,
      automate: job.newConstruction === "yes" || false,
      jobState: job.state,
      contractorId: job.contractorId,
      contractorName: job.contractor
        ? `${job.contractor.firstName} ${job.contractor.lastName || ""}`.trim()
        : null,
      createdAt: formatDate(job.createdAt),
      updatedAt: formatDate(job.updatedAt),
      address: job.address,
      estimatedItems: job.estimatedItems,
      areaSize: job.areaSize,
      roomsAffected: job.roomsAffected,
      units: job.units,
      // Additional fields from entity
      startTimePreference: job.startTimePreference,
      jobsToBeDone: job.jobsToBeDone,
      otherJobsToBeDone: job.otherJobsToBeDone,
      specifyDetails: job.specifyDetails,
      otherSpecifyDetails: job.otherSpecifyDetails,
      otherUnitsDetails: job.otherUnitsDetails,
      city: job.city,
      country: job.country,
      roofPainting: job.roofPainting,
      newConstruction: job.newConstruction,
      comments: job.comments,
      documents: job.documents,
      milestones:job.milestones
    })),
    meta: {
      page,
      totalPages,
      totalRecords: total,
    },
  };
}

export async function getEscrowJobDetails(
  entityManager: EntityManager,
  jobId: string
) {
  const job = await entityManager
    .getRepository(Job)
    .createQueryBuilder("job")
    .leftJoinAndSelect("job.author", "author")
    .leftJoinAndSelect("job.contractor", "contractor")
    .leftJoinAndSelect("job.milestones", "milestones")
    .where("job.id = :jobId", { jobId })
    .getOne();

  if (!job) {
    throw new Error("Job not found");
  }

  return {
    id: job.id,
    title: job.title,
    description: job.specifyDetails,
    otherDescription: job.otherSpecifyDetails,
    comments: job.comments,
    documents: job.documents,
    initiator: {
      id: job.authorId,
      name: job.author
        ? `${job.author.firstName} ${job.author.lastName || ""}`.trim()
        : "N/A",
      email: job.author?.email,
    },
    contractor: job.contractor
      ? {
          id: job.contractorId,
          name: `${job.contractor.firstName} ${
            job.contractor.lastName || ""
          }`.trim(),
          email: job.contractor.email,
        }
      : null,
    budget: parseFloat(job.budget || "0"),
    currency: job.currency,
    category: job.jobsToBeDone,
    otherCategory: job.otherJobsToBeDone,
    status: job.state,
    address: job.address,
    city: job.city,
    country: job.country,
    areaLocation: job.areaLocation,
    areaSize: job.areaSize,
    units: job.units,
    otherUnitsDetails: job.otherUnitsDetails,
    roomsAffected: job.roomsAffected,
    estimatedItems: job.estimatedItems,
    startTimePreference: job.startTimePreference,
    newConstruction: job.newConstruction,
    roofPainting: job.roofPainting,
    milestones:
      job.milestones?.map((milestone) => ({
        id: milestone.id,
        title: milestone.title,
        description: milestone.description,
        amount: milestone.amount,
        currency: milestone.currency,
        status: milestone.state,
        dueDate: milestone.dueDate ? formatDate(milestone.dueDate) : null,
        jobId: milestone.jobId,
        contractorId: milestone.contractorId,
        createdAt: formatDate(milestone.createdAt),
        updatedAt: formatDate(milestone.updatedAt),
      })) || [],
    totalMilestones: job.milestones?.length || 0,
    completedMilestones:
      job.milestones?.filter((m) => m.state === "completed").length || 0,
    totalReleased: calculateReleasedPayment(job.milestones),
    createdAt: formatDate(job.createdAt),
    updatedAt: formatDate(job.updatedAt),
    pinnedAt: job.pinnedAt ? formatDate(job.pinnedAt) : null,
  };
}

// export async function releaseEscrowPayment(
//   entityManager: EntityManager,
//   jobId: string,
//   milestoneId?: string,
//   releaseAll: boolean = false
// ) {
//   const job = await entityManager
//     .getRepository(Job)
//     .createQueryBuilder("job")
//     .leftJoinAndSelect("job.milestones", "milestones")
//     .where("job.id = :jobId", { jobId })
//     .getOne();

//   if (!job) {
//     throw new Error("Job not found");
//   }

//   if (releaseAll) {
//     // Release all pending milestones
//     const updateResult = await entityManager
//       .getRepository(Milestone)
//       .createQueryBuilder()
//       .update(Milestone)
//       .set({
//         state: 'completed',
//         updatedAt: new Date()
//       })
//       .where("jobId = :jobId", { jobId })
//       .andWhere("state != 'completed'")
//       .execute();

//     // Update job status if all milestones are completed
//     await entityManager
//       .getRepository(Job)
//       .update({ id: jobId }, {
//         state: STATE.COMPLETED,
//         updatedAt: new Date()
//       });

//     return {
//       success: true,
//       message: "All escrow payments released successfully",
//       releasedCount: updateResult.affected || 0,
//     };
//   } else if (milestoneId) {
//     // Release specific milestone
//     const result = await entityManager
//       .getRepository(Milestone)
//       .update(
//         { id: milestoneId, jobId: jobId },
//         {
//           state: 'completed',
//           updatedAt: new Date()
//         }
//       );

//     if (result.affected === 0) {
//       throw new Error("Milestone not found or already released");
//     }

//     // Check if all milestones are completed
//     const pendingMilestones = await entityManager
//       .getRepository(Milestone)
//       .count({
//         where: {
//           jobId: jobId,
//           state: 'pending'
//         }
//       });

//     if (pendingMilestones === 0) {
//       await entityManager
//         .getRepository(Job)
//         .update({ id: jobId }, {
//           state: STATE.COMPLETED,
//           updatedAt: new Date()
//         });
//     }

//     return {
//       success: true,
//       message: "Milestone payment released successfully",
//       milestoneId,
//     };
//   }

//   throw new Error("Invalid release parameters");
// }

// export async function getEscrowStats(entityManager: EntityManager) {
//   const totalJobs = await entityManager.getRepository(Job).count();

//   // Get active escrows
//   const activeEscrows = await entityManager
//     .getRepository(Job)
//     .createQueryBuilder("job")
//     .where("job.state IN (:...activeStates)", {
//       activeStates: [STATE.ACTIVE, STATE.FILLED]
//     })
//     .getCount();

//   const completedEscrows = await entityManager.getRepository(Job).count({
//     where: { state: STATE.COMPLETED }
//   });

//   const draftEscrows = await entityManager.getRepository(Job).count({
//     where: { state: STATE.DRAFT }
//   });

//   // Calculate total escrow value for active jobs
//   const escrowValueResult = await entityManager
//     .getRepository(Job)
//     .createQueryBuilder("job")
//     .select("SUM(CAST(job.budget AS DECIMAL))", "totalValue")
//     .where("job.state IN (:...states)", { states: [STATE.ACTIVE, STATE.FILLED] })
//     .andWhere("job.budget IS NOT NULL")
//     .getRawOne();

//   // Calculate released payments from completed milestones
//   const releasedPaymentsResult = await entityManager
//     .getRepository(Milestone)
//     .createQueryBuilder("milestone")
//     .select("SUM(milestone.amount)", "totalReleased")
//     .where("milestone.state = 'completed'")
//     .getRawOne();

//   // Calculate pending escrow value
//   const pendingEscrowResult = await entityManager
//     .getRepository(Milestone)
//     .createQueryBuilder("milestone")
//     .select("SUM(milestone.amount)", "totalPending")
//     .where("milestone.state != 'completed'")
//     .getRawOne();

//   return {
//     totalJobs,
//     activeEscrows,
//     completedEscrows,
//     draftEscrows,
//     pendingEscrows: totalJobs - completedEscrows,
//     totalEscrowValue: parseFloat(escrowValueResult?.totalValue || '0'),
//     totalReleasedPayments: parseFloat(releasedPaymentsResult?.totalReleased || '0'),
//     totalPendingPayments: parseFloat(pendingEscrowResult?.totalPending || '0'),
//     escrowCompletionRate: totalJobs > 0 ? ((completedEscrows / totalJobs) * 100).toFixed(1) : "0",
//   };
// }

// export async function updateJobStatus(
//   entityManager: EntityManager,
//   jobId: string,
//   newStatus: STATE,
//   reason?: string
// ) {
//   const job = await entityManager.getRepository(Job).findOne({
//     where: { id: jobId }
//   });

//   if (!job) {
//     throw new Error("Job not found");
//   }

//   // Validate status
//   if (!Object.values(STATE).includes(newStatus)) {
//     throw new Error(`Invalid status: ${newStatus}. Valid statuses are: ${Object.values(STATE).join(', ')}`);
//   }

//   await entityManager.getRepository(Job).update(
//     { id: jobId },
//     {
//       state: newStatus,
//       updatedAt: new Date(),
//     }
//   );

//   // If job is being marked as completed, update all pending milestones
//   if (newStatus === STATE.COMPLETED) {
//     await entityManager
//       .getRepository(Milestone)
//       .createQueryBuilder()
//       .update(Milestone)
//       .set({
//         state: 'completed',
//         updatedAt: new Date()
//       })
//       .where("jobId = :jobId", { jobId })
//       .andWhere("state != 'completed'")
//       .execute();
//   }

//   return {
//     success: true,
//     message: `Job status updated to ${newStatus}`,
//     previousStatus: job.state,
//     newStatus,
//     reason,
//   };
// }

// New function to get milestone details
// export async function getMilestoneDetails(
//   entityManager: EntityManager,
//   milestoneId: string
// ) {
//   const milestone = await entityManager
//     .getRepository(Milestone)
//     .createQueryBuilder("milestone")
//     .leftJoinAndSelect("milestone.job", "job")
//     .leftJoinAndSelect("job.author", "author")
//     .leftJoinAndSelect("job.contractor", "contractor")
//     .where("milestone.id = :milestoneId", { milestoneId })
//     .getOne();

//   if (!milestone) {
//     throw new Error("Milestone not found");
//   }

//   return {
//     id: milestone.id,
//     title: milestone.title,
//     description: milestone.description,
//     amount: milestone.amount,
//     currency: milestone.currency,
//     state: milestone.state,
//     dueDate: milestone.dueDate ? formatDate(milestone.dueDate) : null,
//     job: {
//       id: milestone.job.id,
//       title: milestone.job.title,
//       author: milestone.job.author ? {
//         id: milestone.job.author.id,
//         name: `${milestone.job.author.firstName} ${milestone.job.author.lastName || ''}`.trim(),
//         email: milestone.job.author.email,
//       } : null,
//       contractor: milestone.job.contractor ? {
//         id: milestone.job.contractor.id,
//         name: `${milestone.job.contractor.firstName} ${milestone.job.contractor.lastName || ''}`.trim(),
//         email: milestone.job.contractor.email,
//       } : null,
//     },
//     createdAt: formatDate(milestone.createdAt),
//     updatedAt: formatDate(milestone.updatedAt),
//   };
// }

// // New function to get jobs by contractor
// export async function getJobsByContractor(
//   entityManager: EntityManager,
//   contractorId: number,
//   page: number = 1,
//   pageSize: number = 10
// ) {
//   const [jobs, total] = await entityManager
//     .getRepository(Job)
//     .createQueryBuilder("job")
//     .leftJoinAndSelect("job.author", "author")
//     .leftJoinAndSelect("job.contractor", "contractor")
//     .leftJoinAndSelect("job.milestones", "milestones")
//     .where("job.contractorId = :contractorId", { contractorId })
//     .orderBy("job.createdAt", "DESC")
//     .skip((page - 1) * pageSize)
//     .take(pageSize)
//     .getManyAndCount();

//   return {
//     data: jobs.map(job => ({
//       id: job.id,
//       title: job.title,
//       budget: parseFloat(job.budget || '0'),
//       currency: job.currency,
//       state: job.state,
//       createdAt: formatDate(job.createdAt),
//       milestoneCount: job.milestones?.length || 0,
//       completedMilestones: job.milestones?.filter(m => m.state === 'completed').length || 0,
//     })),
//     meta: {
//       page,
//       totalPages: Math.ceil(total / pageSize),
//       totalRecords: total,
//     },
//   };
// }

// Helper functions
function formatCurrency(amount: number, currency: string = "USD"): string {
  if (!amount) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(amount);
}

function formatDate(date: Date | string): string {
  if (!date) return "";

  const dateObj = typeof date === "string" ? new Date(date) : date;
  const day = dateObj.getDate().toString().padStart(2, "0");
  const month = (dateObj.getMonth() + 1).toString().padStart(2, "0");
  const year = dateObj.getFullYear();

  return `${day}-${month}-${year}`;
}

function determineMarket(location: string | null, country: any): any {
  // If country is already an object (parsed JSON), return it directly
  if (country && typeof country === "object") {
    return country;
  }

  // If country is a JSON string, parse it
  if (country && typeof country === "string") {
    try {
      return JSON.parse(country);
    } catch (e) {
      console.warn("Failed to parse country JSON:", country);
    }
  }

  // Fallback: return a default market object structure
  return {
    flag: "🌍",
    name: location || "Unknown Location",
    isoCode: "XX",
    currency: "USD",
    latitude: "0",
    longitude: "0",
    phoneCode: "+1",
    timezones: [
      {
        tzName: "Unknown Time",
        zoneName: "Unknown/Unknown",
        gmtOffset: 0,
        abbreviation: "UNK",
        gmtOffsetName: "UTC+00:00",
      },
    ],
  };
}

function calculateReleasedPayment(milestones: any[]): string {
  if (!milestones || milestones.length === 0) return "$0.00";

  const totalReleased = milestones
    .filter((m) => m.state === "completed")
    .reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);

  return formatCurrency(totalReleased);
}
