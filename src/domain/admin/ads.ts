import { EntityManager } from "typeorm";
import { AD_STATE, Advertisement } from "../../database/entity/Advertisement";

interface AdStatistics {
  totalPosts: number
  adsForApproval: number
  flaggedAds: number
}

interface FormattedAdData {
  id: string
  adPost: string
  postInitiator: string
  initiatorId: number
  category: string
  startDate: string | null
  finishDate: string | null
  flagged: boolean
  spend: string
  market: string
  status: string
  createdAt: string
  updatedAt: string
  businessName: string | null
  headline: string | null
  description: string | null
  adType: string | null
  totalBudget: number | null
  totalDays: number | null
  paymentStatus: string | null
  expireAt: string | null
}

interface PaginatedAdResponse {
  data: FormattedAdData[]
  meta: {
    page: number
    totalPages: number
    totalRecords: number
  }
  statistics?: AdStatistics
}

// Specifically for getting ads pending approval
export async function getPendingAdsForApproval(
  entityManager: EntityManager,
  page: number = 1,
  pageSize: number = 10,
  search?: string,
  category?: string,
  includeStatistics: boolean = true
): Promise<PaginatedAdResponse> {
  try {
    const adRepository = entityManager.getRepository(Advertisement)

    // Build query specifically for pending ads only
    const queryBuilder = adRepository.createQueryBuilder('ad')
      .leftJoinAndSelect('ad.author', 'author')
      .where('ad.state = :state', { state: AD_STATE.PENDING })

    // Apply search filter
    if (search) {
      queryBuilder.andWhere(
        '(ad.headline ILIKE :search OR ad.businessName ILIKE :search OR author.firstName ILIKE :search OR author.lastName ILIKE :search OR CAST(ad.id AS TEXT) ILIKE :search)',
        { search: `%${search}%` }
      )
    }

    // Apply category filter
    if (category) {
      queryBuilder.andWhere('ad.adType = :category', { category })
    }

    // Count total pending records
    const totalRecords = await queryBuilder.getCount()

    // Apply pagination
    const offset = (page - 1) * pageSize
    queryBuilder.skip(offset).take(pageSize)

    // Order by creation date (oldest first for approval queue)
    queryBuilder.orderBy('ad.createdAt', 'ASC')

    // Execute query
    const ads = await queryBuilder.getMany()

    // Format the data
    const formattedAds: FormattedAdData[] = ads.map(ad => ({
      id: ad.id,
      adPost: ad.headline || ad.businessName || 'Untitled Ad',
      postInitiator: ad.author ? `${ad.author.firstName || ''} ${ad.author.lastName || ''}`.trim() : 'Unknown',
      initiatorId: ad.authorId,
      category: ad.adType || 'Uncategorized',
      startDate: ad.startAt?.toISOString() || null,
      finishDate: ad.expireAt?.toISOString() || null,
      flagged: false, // Pending ads are not flagged
      spend: ad.totalBudget?.toString() || '0',
      market: ad.audience?.join(', ') || 'General',
      status: ad.state,
      createdAt: ad.createdAt.toISOString(),
      updatedAt: ad.updatedAt.toISOString(),
      businessName: ad.businessName,
      headline: ad.headline,
      description: ad.description,
      adType: ad.adType,
      totalBudget: ad.totalBudget,
      totalDays: ad.totalDays,
      paymentStatus: ad.paymentStatus,
      expireAt: ad.expireAt?.toISOString() || null
    }))

    const totalPages = Math.ceil(totalRecords / pageSize)

    const response: PaginatedAdResponse = {
      data: formattedAds,
      meta: {
        page,
        totalPages,
        totalRecords
      }
    }

    // Include statistics if requested
    if (includeStatistics) {
      response.statistics = await getAdStatistics(entityManager)
    }

    return response
  } catch (error) {
    console.error('Error fetching pending ads for approval:', error)
    throw new Error('Failed to fetch pending ads for approval')
  }
}

export async function getAdStatistics(
  entityManager: EntityManager
): Promise<AdStatistics> {
  try {
    const adRepository = entityManager.getRepository(Advertisement)

    const [totalPosts, adsForApproval, flaggedAds] = await Promise.all([
      adRepository.count(),
      adRepository.count({ where: { state: AD_STATE.PENDING } }),
      adRepository.count({ where: { state: AD_STATE.FLAGGED } })
    ])

    return {
      totalPosts,
      adsForApproval,
      flaggedAds
    }
  } catch (error) {
    console.error('Error fetching ad statistics:', error)
    throw new Error('Failed to fetch ad statistics')
  }
}

// General function for getting ads with flexible filtering
export async function getFormattedAdsData(
  entityManager: EntityManager,
  page: number = 1,
  pageSize: number = 10,
  search?: string,
  category?: string,
  status?: string,
  includeStatistics: boolean = true
): Promise<PaginatedAdResponse> {
  try {
    const adRepository = entityManager.getRepository(Advertisement)

    // Build query with relations
    const queryBuilder = adRepository.createQueryBuilder('ad')
      .leftJoinAndSelect('ad.author', 'author')

    // Apply search filter
    if (search) {
      queryBuilder.andWhere(
        '(ad.headline ILIKE :search OR ad.businessName ILIKE :search OR author.firstName ILIKE :search OR author.lastName ILIKE :search OR CAST(ad.id AS TEXT) ILIKE :search)',
        { search: `%${search}%` }
      )
    }

    // Apply category filter
    if (category) {
      queryBuilder.andWhere('ad.adType = :category', { category })
    }

    // Apply status filter
    if (status && status !== 'all') {
      const stateMap = {
        'flagged': AD_STATE.FLAGGED,
        'pending': AD_STATE.PENDING,
        'active': AD_STATE.ACTIVE,
        'expired': AD_STATE.EXPIRED
      }

      if (stateMap[status as keyof typeof stateMap]) {
        queryBuilder.andWhere('ad.state = :state', { state: stateMap[status as keyof typeof stateMap] })
      }
    }

    // Count total records
    const totalRecords = await queryBuilder.getCount()

    // Apply pagination
    const offset = (page - 1) * pageSize
    queryBuilder.skip(offset).take(pageSize)

    // Order by creation date (newest first)
    queryBuilder.orderBy('ad.createdAt', 'DESC')

    // Execute query
    const ads = await queryBuilder.getMany()

    // Format the data
    const formattedAds: FormattedAdData[] = ads.map(ad => ({
      id: ad.id,
      adPost: ad.headline || ad.businessName || 'Untitled Ad',
      postInitiator: ad.author ? `${ad.author.firstName || ''} ${ad.author.lastName || ''}`.trim() : 'Unknown',
      initiatorId: ad.authorId,
      category: ad.adType || 'Uncategorized',
      startDate: ad.startAt?.toISOString() || null,
      finishDate: ad.expireAt?.toISOString() || null,
      flagged: ad.state === AD_STATE.FLAGGED,
      spend: ad.totalBudget?.toString() || '0',
      market: ad.audience?.join(', ') || 'General',
      status: ad.state,
      createdAt: ad.createdAt.toISOString(),
      updatedAt: ad.updatedAt.toISOString(),
      businessName: ad.businessName,
      headline: ad.headline,
      description: ad.description,
      adType: ad.adType,
      totalBudget: ad.totalBudget,
      totalDays: ad.totalDays,
      paymentStatus: ad.paymentStatus,
      expireAt: ad.expireAt?.toISOString() || null,
      documents: ad.documents || [],
    }));

    const totalPages = Math.ceil(totalRecords / pageSize)

    const response: PaginatedAdResponse = {
      data: formattedAds,
      meta: {
        page,
        totalPages,
        totalRecords
      }
    }

    // Include statistics if requested
    // if (includeStatistics) {
    response.statistics = await getAdStatistics(entityManager)
    // }

    return response
  } catch (error) {
    console.error('Error fetching ads data:', error)
    throw new Error('Failed to fetch ads data')
  }
}

export async function approveAd(
  entityManager: EntityManager,
  adId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const adRepository = entityManager.getRepository(Advertisement)

    // Find the ad and ensure it's pending
    const ad = await adRepository.findOne({
      where: {
        id: adId,
        state: AD_STATE.PENDING 
      }
    })

    if (!ad) {
      return { success: false, message: 'Pending ad not found' }
    }

    // Update ad status to active
    await adRepository.update(adId, {
      state: AD_STATE.ACTIVE,
      updatedAt: new Date()
    })

    return { success: true, message: 'Ad approved and activated successfully' }
  } catch (error) {
    console.error('Error approving ad:', error)
    throw new Error('Failed to approve ad')
  }
}

export async function rejectAd(
  entityManager: EntityManager,
  adId: string,
  reason?: {
    [key: string]: {
      reason: string;
    };
  }
): Promise<{ success: boolean; message: string }> {
  try {
    const adRepository = entityManager.getRepository(Advertisement)

    // Find the ad and ensure it's pending
    const ad = await adRepository.findOne({
      where: {
        id: adId,
        state: AD_STATE.PENDING 
      }
    })

    if (!ad) {
      return { success: false, message: 'Pending ad not found' }
    }

    // Update to flagged state
    const updateData: any = {
      state: AD_STATE.FLAGGED,
      updatedAt: new Date(),
      reason: reason
    }

    await adRepository.update(adId, updateData)

    return { success: true, message: 'Ad rejected successfully' }
  } catch (error) {
    console.error('Error rejecting ad:', error)
    throw new Error('Failed to reject ad')
  }
}

export async function flagAd(
  entityManager: EntityManager,
  adId: string,
  flagReason?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const adRepository = entityManager.getRepository(Advertisement)

    // Find the ad
    const ad = await adRepository.findOne({ where: { id: adId } })

    if (!ad) {
      return { success: false, message: 'Ad not found' }
    }

    // Update ad to flagged status
    const updateData: any = {
      state: AD_STATE.FLAGGED,
      updatedAt: new Date()
    }

    await adRepository.update(adId, updateData)

    return { success: true, message: 'Ad flagged successfully' }
  } catch (error) {
    console.error('Error flagging ad:', error)
    throw new Error('Failed to flag ad')
  }
}

export async function bulkApproveAds(
  entityManager: EntityManager,
  adIds: string[]
): Promise<{ success: boolean; message: string; approvedCount: number }> {
  try {
    const adRepository = entityManager.getRepository(Advertisement)

    // Update multiple pending ads to active status
    const result = await adRepository.update(
      {
        id: adIds as any,
        state: AD_STATE.PENDING
      },
      {
        state: AD_STATE.ACTIVE,
        updatedAt: new Date()
      }
    )

    return {
      success: true,
      message: `${result.affected || 0} ads approved and activated successfully`,
      approvedCount: result.affected || 0
    }
  } catch (error) {
    console.error('Error bulk approving ads:', error)
    throw new Error('Failed to bulk approve ads')
  }
}