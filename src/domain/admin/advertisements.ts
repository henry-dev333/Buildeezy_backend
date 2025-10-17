import { EntityManager } from 'typeorm';
import { Advertisement, AD_STATE } from '../../database/entity/Advertisement';

export function adsManagementStats({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    page = 1,
    limit = 10,
  }: {
    page?: number;
    limit?: number;
  }): Promise<{
    totalAdsPosts: number;
    totalAdsApproval: number;
    totalFlag: number;
    ads: {
      totalPages: number;
      currentPage: number;
      data: {
        id: string;
        state: string;
        adType: string | null;
        businessName: string | null;
        headline: string | null;
        duration: string | null;
        startAt: Date | null;
        expireAt: Date | null;
        createdAt: Date;
        authorId: number;
        logo: string;
      }[];
    };
  }> => {
    const offset = (page - 1) * limit;

    // Count total advertisements
    const totalAdsPosts = await entityManager.getRepository(Advertisement).count();

    // Count advertisements where state = PENDING
    const totalAdsApproval = await entityManager
      .getRepository(Advertisement)
      .count({ where: { state: AD_STATE.PENDING } });

    // Count advertisements where state = FLAGGED
    const totalFlag = await entityManager
      .getRepository(Advertisement)
      .count({ where: { state: AD_STATE.FLAGGED } });

    // Paginate advertisements
    const [ads, total] = await entityManager.getRepository(Advertisement).findAndCount({
      skip: offset,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    // Calculate total pages
    const totalPages = Math.ceil(total / limit);

    // Format results
    return {
      totalAdsPosts,
      totalAdsApproval,
      totalFlag,
      ads: {
        totalPages,
        currentPage: page,
        data: ads.map((ad) => ({
          id: ad.id,
          state: ad.state,
          adType: ad.adType,
          businessName: ad.businessName,
          headline: ad.headline,
          duration: ad.duration,
          startAt: ad.startAt,
          expireAt: ad.expireAt,
          createdAt: ad.createdAt,
          authorId: ad.authorId,
          logo: ad.logo
        })),
      },
    };
  };
}

export function findAdsById({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async (adsId: string): Promise<Advertisement | null> => {
    const advertisement = await entityManager
      .getRepository(Advertisement)
      .findOne({
        where: { id: adsId },
      });
      
    return advertisement;
  };
}

export function approveAds({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (adsId: string) => {
    await entityManager.update(
      Advertisement,
      { id: adsId },
      { state: AD_STATE.ACTIVE }
    )
  }
}

export function flagAds({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (adsId: string) => {
    await entityManager.update(
      Advertisement,
      { id: adsId },
      { state: AD_STATE.FLAGGED }
    )
  }
}