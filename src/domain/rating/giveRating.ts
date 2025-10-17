import { EntityManager } from 'typeorm'
import { Rating, CountryData, CityData, REVIEW_TYPE } from '../../database/entity/Rating'
import { ExternalRatingArgs } from '../externalRating/giveExternalRating'

export type RatingArgs = {
  quality: number
  timelineMeeetings: number
  costing: number
  experince: number
  likes: string
  dislikes: string
}

// Helper function to convert string to enum
function parseReviewType(reviewType?: REVIEW_TYPE | string): REVIEW_TYPE {
  if (reviewType === 'contractor_reviewing_client' || reviewType === REVIEW_TYPE.CONTRACTOR_REVIEWING_CLIENT) {
    return REVIEW_TYPE.CONTRACTOR_REVIEWING_CLIENT;
  }
  return REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR;
}

// Enhanced ExternalRatingArgs to support temp contractors/clients and custom jobs
export type EnhancedExternalRatingArgs = ExternalRatingArgs & {
  // Rating reason fields
  qualityReason?: string | null
  timelineMeeetingsReason?: string | null
  costingReason?: string | null
  experinceReason?: string | null
  
  // NEW: Review type - make it optional and accept both string and enum
  reviewType?: REVIEW_TYPE | 'client_reviewing_contractor' | 'contractor_reviewing_client'
  
  // Temp contractor fields
  tempContractorId?: number | null
  tempContractorEmail?: string | null
  tempContractorFirstName?: string | null
  tempContractorLastName?: string | null
  
  isPending?: boolean
  
  // Job-related fields
  jobId?: string | null
  customJobDetails?: string | null
  customServiceDetails?: string | null
  
  // Enhanced location fields
  country?: CountryData | null
  city?: CityData | null
  
  // Date fields
  startDate?: Date | null
  endDate?: Date | null
  
  // Other fields
  cost?: string | null
  services?: string[] | null
}

export function giveRating({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    userId,
    contractorId,
    jobId,
    payload,
  }: {
    userId: number
    jobId: string
    contractorId: number
    payload: RatingArgs
  }) => {
    return await entityManager.save(Rating, {
      clientId: userId,
      jobId,
      contractorId,
      // NEW: Set review metadata
      authorId: userId,
      targetId: contractorId,
      reviewType: REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR,
      ...payload,
    })
  }
}

// FIXED: Updated function signature to accept both contractorId (for backward compatibility) and targetUserId
export function giveRatingWithoutJob({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    userId,
    contractorId, // Keep for backward compatibility
    targetUserId, // New parameter name
    payload,
  }: {
    userId: number;
    contractorId?: number; // Make optional for backward compatibility
    targetUserId?: number; // Make optional but preferred
    payload: EnhancedExternalRatingArgs;
  }) => {
    // FIXED: Use targetUserId if provided, otherwise fall back to contractorId
    const actualTargetUserId = targetUserId ?? contractorId ?? null;
    
    // Determine review type
    const reviewType: REVIEW_TYPE = parseReviewType(payload.reviewType);
    
    console.log('🔍 DUPLICATION CHECK - Input:', {
      userId,
      contractorId, // For debugging
      targetUserId, // For debugging
      actualTargetUserId,
      jobId: payload.jobId,
      reviewType,
      isClientReviewing: reviewType === REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR
    });
    
    // IMPROVED: Enhanced duplication check that works with both old and new schema
    if (actualTargetUserId && payload.jobId) {
      let existingRating;
      
      // Strategy 1: Try the new method with composite unique constraint
      try {
        existingRating = await entityManager.findOne(Rating, {
          where: {
            authorId: userId,
            targetId: actualTargetUserId,
            jobId: payload.jobId,
            reviewType: reviewType,
          },
        });
        
        console.log('🔍 New method duplication check result:', {
          found: !!existingRating,
          method: 'new (authorId/targetId/reviewType/jobId)'
        });
        
      } catch (error) {
        console.log('🔍 New method failed, trying fallback approaches');
        
        // Strategy 2: Check by author, target, job, and review type (without enum constraint)
        try {
          const reviewTypeString = reviewType === REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR 
            ? 'client_reviewing_contractor' 
            : 'contractor_reviewing_client';
            
          existingRating = await entityManager
            .createQueryBuilder(Rating, 'rating')
            .where('rating.authorId = :authorId', { authorId: userId })
            .andWhere('rating.targetId = :targetId', { targetId: actualTargetUserId })
            .andWhere('rating.jobId = :jobId', { jobId: payload.jobId })
            .andWhere('rating.reviewType = :reviewType', { reviewType: reviewTypeString })
            .getOne();
            
          console.log('🔍 Query builder method result:', {
            found: !!existingRating,
            method: 'queryBuilder'
          });
          
        } catch (queryError) {
          console.log('🔍 Query builder failed, using legacy method');
          
          // Strategy 3: Legacy backward compatibility check
          if (reviewType === REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR) {
            // Client reviewing contractor - check using old fields
            existingRating = await entityManager.findOne(Rating, {
              where: {
                clientId: userId,
                contractorId: actualTargetUserId,
                jobId: payload.jobId,
              },
            });
          } else {
            // Contractor reviewing client - check using reversed old fields
            // Need to be more specific to avoid false positives
            existingRating = await entityManager
              .createQueryBuilder(Rating, 'rating')
              .where('rating.clientId = :clientId', { clientId: actualTargetUserId })
              .andWhere('rating.contractorId = :contractorId', { contractorId: userId })
              .andWhere('rating.jobId = :jobId', { jobId: payload.jobId })
              // Additional safety check: if authorId exists, use it to verify this is actually a contractor review
              .andWhere('(rating.authorId IS NULL OR rating.authorId = :authorId)', { authorId: userId })
              .getOne();
          }
          
          console.log('🔍 Legacy method result:', {
            found: !!existingRating,
            method: 'legacy',
            reviewType
          });
        }
      }

      if (existingRating) {
        const reviewTypeText = reviewType === REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR ? 'contractor' : 'client';
        throw new Error(`You have already submitted a ${reviewTypeText} review for this job`);
      }
    }

    // Temp contractor check (unchanged)
    if (payload.tempContractorId && reviewType === REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR) {
      const existingTempRating = await entityManager.findOne(Rating, {
        where: {
          tempContractorId: payload.tempContractorId,
          jobId: payload.jobId || null,
          isPending: true,
        },
      });

      if (existingTempRating) {
        throw new Error(`You have already submitted a review for this contractor`);
      }
    }
    
    // Create rating data with proper field assignment
    const ratingData: any = {
      // Core rating fields
      quality: payload.quality,
      timelineMeeetings: payload.timelineMeeetings,
      costing: payload.costing,
      experince: payload.experince,
      likes: payload.likes || null,
      dislikes: payload.dislikes || null,
      
      // Reason fields
      qualityReason: payload.qualityReason || null,
      timelineMeeetingsReason: payload.timelineMeeetingsReason || null,
      costingReason: payload.costingReason || null,
      experinceReason: payload.experinceReason || null,
      
      // Always set old fields for backward compatibility
      clientId: reviewType === REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR ? userId : actualTargetUserId,
      contractorId: reviewType === REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR ? actualTargetUserId : userId,
      
      // New fields for proper relationship tracking
      authorId: userId,
      targetId: actualTargetUserId,
      reviewType: reviewType,
      
      // Other fields
      startDate: payload.startDate || null,
      endDate: payload.endDate || null,
      cost: payload.cost || null,
      services: payload.services || null,
      country: payload.country || null,
      city: payload.city || null,
      tempContractorId: payload.tempContractorId || null,
      tempContractorEmail: payload.tempContractorEmail || null,
      tempContractorFirstName: payload.tempContractorFirstName || null,
      tempContractorLastName: payload.tempContractorLastName || null,
      isPending: payload.isPending || false,
      jobId: payload.jobId || null,
      customJobDetails: payload.customJobDetails || null,
      customServiceDetails: payload.customServiceDetails || null,
    };

    console.log('🔍 Creating rating with data:', {
      clientId: ratingData.clientId,
      contractorId: ratingData.contractorId,
      authorId: ratingData.authorId,
      targetId: ratingData.targetId,
      reviewType: ratingData.reviewType,
      jobId: ratingData.jobId
    });

    // Use create + save to ensure proper entity handling
    const rating = entityManager.create(Rating, ratingData);
    return await entityManager.save(rating);
  };
}