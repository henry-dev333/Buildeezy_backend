// Alternative: Pure TypeORM version (recommended)
// domain/advertisement/analytics.service.ts

import { EntityManager } from "typeorm";
import { Advertisement } from "../../database/entity/Advertisement";
import { AdvertisementImpression } from "../../database/entity/AdvertisementImpression";
import { AdvertisementLike } from "../../database/entity/AdvertisementLike";
import { AdvertisementViews } from "../../database/entity/AdvertisementViews";
import { AdvertisementComment } from "../../database/entity/AdvertisementComment";

export class AdAnalyticsService {
  static async getAdImpressionAnalytics(
    entityManager: EntityManager,
    adId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<{
    dailyImpressions: Array<{
      date: string;
      count: number;
      cumulativeCount: number;
    }>;
    totalImpressions: number;
    uniqueUsers: number;
  }> {
    // Verify ad exists
    const adRepo = entityManager.getRepository(Advertisement);
    const ad = await adRepo.findOne({ where: { id: adId } });
    
    if (!ad) {
      throw new Error("Advertisement not found");
    }

    // Set default date range if not provided
    const now = new Date();
    const adStartDate = new Date(ad.startAt || ad.createdAt);
    const adEndDate = new Date(ad.expireAt || now);
    
    // Use provided dates or default to ad lifecycle dates
    const defaultStartDate = startDate || adStartDate;
    const defaultEndDate = endDate || new Date(Math.min(now.getTime(), adEndDate.getTime()));

    console.log('Analytics date range:', {
      requestedStart: startDate?.toISOString(),
      requestedEnd: endDate?.toISOString(),
      actualStart: defaultStartDate.toISOString(),
      actualEnd: defaultEndDate.toISOString(),
      adId
    });

    // Use pure TypeORM - it will handle the column mapping correctly
    const impressionRepo = entityManager.getRepository(AdvertisementImpression);

    // FIXED: Get daily impression counts without date filter first to debug
    const allDailyData = await impressionRepo
      .createQueryBuilder("impression")
      .select("DATE(impression.createdAt)", "date")
      .addSelect("COUNT(*)", "count")
      .where("impression.advertisementId = :adId", { adId })
      .groupBy("DATE(impression.createdAt)")
      .orderBy("DATE(impression.createdAt)", "ASC")
      .getRawMany();

    console.log('ALL daily data (no filter):', allDailyData);

    // FIXED: Get daily impression counts with proper date handling
    const dailyData = await impressionRepo
      .createQueryBuilder("impression")
      .select("DATE(impression.createdAt)", "date")
      .addSelect("COUNT(*)", "count")
      .where("impression.advertisementId = :adId", { adId })
      .andWhere("DATE(impression.createdAt) >= DATE(:startDate)", { 
        startDate: defaultStartDate.toISOString().split('T')[0] 
      })
      .andWhere("DATE(impression.createdAt) <= DATE(:endDate)", { 
        endDate: defaultEndDate.toISOString().split('T')[0] 
      })
      .groupBy("DATE(impression.createdAt)")
      .orderBy("DATE(impression.createdAt)", "ASC")
      .getRawMany();

    console.log('Filtered daily data:', {
      query: 'DATE filtering',
      startDate: defaultStartDate.toISOString().split('T')[0],
      endDate: defaultEndDate.toISOString().split('T')[0],
      results: dailyData
    });

    // Alternative query method if the above doesn't work
    if (dailyData.length === 0 && allDailyData.length > 0) {
      console.log('Trying alternative date filtering...');
      
      const alternativeDailyData = await impressionRepo
        .createQueryBuilder("impression")
        .select("DATE(impression.createdAt)", "date")
        .addSelect("COUNT(*)", "count")
        .where("impression.advertisementId = :adId", { adId })
        .andWhere("impression.createdAt >= :startDate", { startDate: defaultStartDate })
        .andWhere("impression.createdAt <= :endDate", { endDate: defaultEndDate })
        .groupBy("DATE(impression.createdAt)")
        .orderBy("DATE(impression.createdAt)", "ASC")
        .getRawMany();
      
      console.log('Alternative daily data:', alternativeDailyData);
      
      // Use the alternative data if it has results
      if (alternativeDailyData.length > 0) {
        dailyData.splice(0, dailyData.length, ...alternativeDailyData);
      }
    }

    // Get total impressions and unique users using TypeORM
    const totals = await impressionRepo
      .createQueryBuilder("impression")
      .select("COUNT(*)", "totalImpressions")
      .addSelect("COUNT(DISTINCT impression.userId)", "uniqueUsers")
      .where("impression.advertisementId = :adId", { adId })
      .andWhere("impression.createdAt >= :startDate", { startDate: defaultStartDate })
      .andWhere("impression.createdAt <= :endDate", { endDate: defaultEndDate })
      .getRawOne();

    console.log('Totals from DB:', totals);

    // Fill in missing dates with zero counts
    const dailyImpressions = this.fillMissingDates(
      dailyData,
      defaultStartDate,
      defaultEndDate
    );

    console.log('Final result summary:', {
      totalDays: dailyImpressions.length,
      daysWithData: dailyImpressions.filter(day => day.count > 0).length,
      totalImpressions: parseInt(totals.totalImpressions) || 0,
      daysWithDataDetails: dailyImpressions.filter(day => day.count > 0)
    });

    return {
      dailyImpressions,
      totalImpressions: parseInt(totals.totalImpressions) || 0,
      uniqueUsers: parseInt(totals.uniqueUsers) || 0,
    };
  }

  private static fillMissingDates(
    dailyData: Array<{ date: string | Date; count: string | number }>,
    startDate: Date,
    endDate: Date
  ): Array<{ date: string; count: number; cumulativeCount: number }> {
    console.log('fillMissingDates input:', {
      dailyData,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString()
    });

    const result: Array<{ date: string; count: number; cumulativeCount: number }> = [];
    
    // Create a map from the database results
    const dataMap = new Map<string, number>();
    dailyData.forEach(item => {
      // Handle both string and Date types properly
      let dateStr: string;
      if (typeof item.date === 'string') {
        dateStr = item.date;
      } else if (item.date instanceof Date) {
        dateStr = item.date.toISOString().split('T')[0];
      } else {
        // Handle any other type by converting to string
        dateStr = String(item.date);
      }
      
      const count = typeof item.count === 'number' ? item.count : parseInt(String(item.count)) || 0;
      dataMap.set(dateStr, count);
      console.log('Mapped date:', dateStr, 'count:', count);
    });

    let cumulativeCount = 0;
    const currentDate = new Date(startDate);
    
    // Ensure we're working with the start of each day in local timezone
    currentDate.setHours(0, 0, 0, 0);
    const endDateTime = new Date(endDate);
    endDateTime.setHours(23, 59, 59, 999);
    
    console.log('Date iteration:', {
      start: currentDate.toISOString(),
      end: endDateTime.toISOString()
    });
    
    let dayCount = 0;
    while (currentDate <= endDateTime) {
      const dateString = currentDate.toISOString().split('T')[0];
      const count = dataMap.get(dateString) || 0;
      cumulativeCount += count;
      
      result.push({
        date: dateString,
        count,
        cumulativeCount,
      });
      
      if (count > 0) {
        console.log('Found data for date:', dateString, 'count:', count);
      }
      
      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
      dayCount++;
      
      // Safety check to prevent infinite loops
      if (dayCount > 400) {
        console.warn('Breaking date loop at 400 days');
        break;
      }
    }

    console.log('fillMissingDates result:', {
      totalDays: result.length,
      daysWithData: result.filter(day => day.count > 0).length,
      daysWithDataDetails: result.filter(day => day.count > 0)
    });

    return result;
  }

  static async getAdComprehensiveAnalytics(
    entityManager: EntityManager,
    adId: string
  ) {
    const impressionAnalytics = await this.getAdImpressionAnalytics(entityManager, adId);
    
    // Get additional analytics using TypeORM repositories
    const likeRepo = entityManager.getRepository(AdvertisementLike);
    const viewRepo = entityManager.getRepository(AdvertisementViews);
    const commentRepo = entityManager.getRepository(AdvertisementComment);

    const [totalLikes, totalViews, totalComments] = await Promise.all([
      likeRepo.count({ where: { advertisementId: adId } }),
      viewRepo.count({ where: { advertisementId: adId } }),
      commentRepo.count({ where: { advertisementId: adId } }),
    ]);

    return {
      impressions: impressionAnalytics,
      engagement: {
        totalLikes,
        totalViews,
        totalComments,
      },
    };
  }

  // Additional method for real-time analytics
  static async getAdEngagementByDateRange(
    entityManager: EntityManager,
    adId: string,
    startDate: Date,
    endDate: Date
  ) {
    const likeRepo = entityManager.getRepository(AdvertisementLike);
    const viewRepo = entityManager.getRepository(AdvertisementViews);
    const commentRepo = entityManager.getRepository(AdvertisementComment);

    // Get daily engagement data
    const dailyLikes = await likeRepo
      .createQueryBuilder("like")
      .select("DATE(like.createdAt)", "date")
      .addSelect("COUNT(*)", "count")
      .where("like.advertisementId = :adId", { adId })
      .andWhere("like.createdAt >= :startDate", { startDate })
      .andWhere("like.createdAt <= :endDate", { endDate })
      .groupBy("DATE(like.createdAt)")
      .orderBy("DATE(like.createdAt)", "ASC")
      .getRawMany();

    const dailyViews = await viewRepo
      .createQueryBuilder("view")
      .select("DATE(view.createdAt)", "date")
      .addSelect("COUNT(*)", "count")
      .where("view.advertisementId = :adId", { adId })
      .andWhere("view.createdAt >= :startDate", { startDate })
      .andWhere("view.createdAt <= :endDate", { endDate })
      .groupBy("DATE(view.createdAt)")
      .orderBy("DATE(view.createdAt)", "ASC")
      .getRawMany();

    const dailyComments = await commentRepo
      .createQueryBuilder("comment")
      .select("DATE(comment.createdAt)", "date")
      .addSelect("COUNT(*)", "count")
      .where("comment.advertisementId = :adId", { adId })
      .andWhere("comment.createdAt >= :startDate", { startDate })
      .andWhere("comment.createdAt <= :endDate", { endDate })
      .groupBy("DATE(comment.createdAt)")
      .orderBy("DATE(comment.createdAt)", "ASC")
      .getRawMany();

    return {
      dailyLikes,
      dailyViews,
      dailyComments,
    };
  }
}