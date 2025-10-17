import { EntityManager } from "typeorm";
import { Catalogue } from "../../database/entity/Catalogue";
import { Transaction, ReferenceType } from "../../database/entity/Transaction";
import { User } from "../../database/entity/User";

class AdminService {
  static async getRevenueData(
    startDate: string,
    endDate: string,
    entityManager: EntityManager,
    page: number = 1,
    limit: number = 10,
    country: string | null = null,
    keyword: string | null = null
  ) {
    console.log("=== Revenue Service Start ===");

    // Helper functions for date handling (same as dashboard service)
    function getStartOfDay(date: Date) {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
    }
    
    function getEndOfDay(date: Date) {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
    }

    let start: Date;
    let end: Date;

    
    if (!startDate || !endDate) {
      // Default last 30 days
      const now = new Date();
      end = getEndOfDay(now);
      const last30 = new Date();
      last30.setDate(now.getDate() - 30);
      start = getStartOfDay(last30);
    } else {
      start = getStartOfDay(new Date(startDate));
      end = getEndOfDay(new Date(endDate));
    }
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new Error("Invalid startDate or endDate");
    }

    // Calculate previous period for growth comparison
    const diffInMs = end.getTime() - start.getTime();
    const diffInDays = diffInMs / (1000 * 60 * 60 * 24);

    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);

    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - diffInDays);

    console.log("Date ranges:", {
      current: { start, end },
      previous: { prevStart, prevEnd },
    });

    try {
      const transactionRepo = entityManager.getRepository(Transaction);
      const userRepo = entityManager.getRepository(User);

      // --- TOP CARDS DATA ---

      // 1. Total Revenue (current period)
      const totalRevenueResult = await transactionRepo
        .createQueryBuilder("transaction")
        .select("SUM(transaction.amount)", "totalRevenue")
        .where("transaction.createdAt BETWEEN :start AND :end", { start, end })
        .getRawOne();

      const totalRevenue = parseFloat(totalRevenueResult.totalRevenue) || 0;

      // Previous period total revenue for growth calculation
      const previousTotalRevenueResult = await transactionRepo
        .createQueryBuilder("transaction")
        .select("SUM(transaction.amount)", "totalRevenue")
        .where("transaction.createdAt BETWEEN :prevStart AND :prevEnd", { 
          prevStart, 
          prevEnd 
        })
        .getRawOne();

      const previousTotalRevenue = parseFloat(previousTotalRevenueResult.totalRevenue) || 0;

      // 2. Total Ad Sales (current period)
      const totalAdSalesResult = await transactionRepo
        .createQueryBuilder("transaction")
        .select("SUM(transaction.amount)", "totalAdSales")
        .where("transaction.referenceType = :refType", {
          refType: ReferenceType.ADS,
        })
        .andWhere("transaction.createdAt BETWEEN :start AND :end", { start, end })
        .getRawOne();

      const totalAdSales = parseFloat(totalAdSalesResult.totalAdSales) || 0;

      // Previous period ad sales
      const previousAdSalesResult = await transactionRepo
        .createQueryBuilder("transaction")
        .select("SUM(transaction.amount)", "totalAdSales")
        .where("transaction.referenceType = :refType", {
          refType: ReferenceType.ADS,
        })
        .andWhere("transaction.createdAt BETWEEN :prevStart AND :prevEnd", { 
          prevStart, 
          prevEnd 
        })
        .getRawOne();

      const previousAdSales = parseFloat(previousAdSalesResult.totalAdSales) || 0;

      // 3. Total Catalogue Sales (current period)
      const totalCatalogueSalesResult = await transactionRepo
        .createQueryBuilder("transaction")
        .select("SUM(transaction.amount)", "totalCatalogueSales")
        .where("transaction.referenceType = :refType", {
          refType: ReferenceType.CATALOG,
        })
        .andWhere("transaction.createdAt BETWEEN :start AND :end", { start, end })
        .getRawOne();

      const totalCatalogueSales = parseFloat(totalCatalogueSalesResult.totalCatalogueSales) || 0;

      // Previous period catalogue sales
      const previousCatalogueSalesResult = await transactionRepo
        .createQueryBuilder("transaction")
        .select("SUM(transaction.amount)", "totalCatalogueSales")
        .where("transaction.referenceType = :refType", {
          refType: ReferenceType.CATALOG,
        })
        .andWhere("transaction.createdAt BETWEEN :prevStart AND :prevEnd", { 
          prevStart, 
          prevEnd 
        })
        .getRawOne();

      const previousCatalogueSales = parseFloat(previousCatalogueSalesResult.totalCatalogueSales) || 0;

      // 4. Total Talent Sales - FIXED: Query milestones table for platform fees
      let totalTalentSales = 0;
      let previousTalentSales = 0;
      
      try {
        // Current period talent sales from milestones platform fees
        const talentSalesResult = await entityManager
          .createQueryBuilder()
          .select("SUM(CAST(milestones.platformFees AS DECIMAL(10,2)))", "totalTalentSales")
          .from("milestones", "milestones")
          .where("milestones.platformFees IS NOT NULL")
          .andWhere("milestones.platformFees != ''")
          .andWhere("milestones.createdAt BETWEEN :start AND :end", { start, end })
          .getRawOne();

        totalTalentSales = parseFloat(talentSalesResult.totalTalentSales) || 0;

        // Previous period talent sales
        const previousTalentSalesResult = await entityManager
          .createQueryBuilder()
          .select("SUM(CAST(milestones.platformFees AS DECIMAL(10,2)))", "totalTalentSales")
          .from("milestones", "milestones")
          .where("milestones.platformFees IS NOT NULL")
          .andWhere("milestones.platformFees != ''")
          .andWhere("milestones.createdAt BETWEEN :prevStart AND :prevEnd", { 
            prevStart, 
            prevEnd 
          })
          .getRawOne();

        previousTalentSales = parseFloat(previousTalentSalesResult.totalTalentSales) || 0;
      } catch (talentError) {
        console.log("Error fetching talent sales, setting to 0:", talentError);
        totalTalentSales = 0;
        previousTalentSales = 0;
      }

      // Total Users (for revenue per user calculation)
      const totalUsersResult = await userRepo
        .createQueryBuilder("user")
        .select("COUNT(user.id)", "totalUsers")
        .getRawOne();

      const totalUsers = parseInt(totalUsersResult.totalUsers) || 1;

      // --- MARKET BREAKDOWN DATA ---

      // Total Revenue by Market
      const totalRevenueByMarket = await this.getRevenueByMarket(
        entityManager,
        null,
        start,
        end,
        prevStart,
        prevEnd
      );

      // Ad Sales by Market - Convert enum to string
      const adSalesByMarket = await this.getRevenueByMarket(
        entityManager,
        ReferenceType.ADS as string,
        start,
        end,
        prevStart,
        prevEnd
      );

      // Catalogue Sales by Market - Convert enum to string
      const catalogueSalesByMarket = await this.getRevenueByMarket(
        entityManager,
        ReferenceType.CATALOG as string,
        start,
        end,
        prevStart,
        prevEnd
      );

      // Talent Sales by Market - FIXED: Use milestones data
      const talentSalesByMarket = await this.getTalentSalesByMarket(
        entityManager,
        start,
        end,
        prevStart,
        prevEnd
      );

      // Revenue per User by Market
      const revenuePerUserByMarket = await this.getRevenuePerUserByMarket(
        entityManager,
        start,
        end,
        prevStart,
        prevEnd
      );

      // --- BUILD RESPONSE MATCHING DASHBOARD FORMAT ---
      const response = {
        // Top Cards with growth percentages
        totalRevenue: totalRevenue,
        totalRevenueGrowth: this.calculateGrowthPercentage(totalRevenue, previousTotalRevenue),
        totalAdSales: totalAdSales,
        totalAdSalesGrowth: this.calculateGrowthPercentage(totalAdSales, previousAdSales),
        totalCatalogueSales: totalCatalogueSales,
        totalCatalogueSalesGrowth: this.calculateGrowthPercentage(totalCatalogueSales, previousCatalogueSales),
        totalTalentSales: totalTalentSales,
        totalTalentSalesGrowth: this.calculateGrowthPercentage(totalTalentSales, previousTalentSales),
        totalUsers: totalUsers,
        country: country || "all",
        dateRange: {
          startDate: start.toISOString().split('T')[0],
          endDate: end.toISOString().split('T')[0],
          previousStartDate: prevStart.toISOString().split('T')[0],
          previousEndDate: prevEnd.toISOString().split('T')[0]
        },

        // Market Breakdown Data
        market: {
          totalRevenue: totalRevenueByMarket.map((item) => ({
            country: item.market,
            total: item.revenue,
            percentageGrowth: item.growth,
          })),
          adsRevenue: adSalesByMarket.map((item) => ({
            country: item.market,
            total: item.revenue,
            percentageGrowth: item.growth,
          })),
          catalogueRevenue: catalogueSalesByMarket.map((item) => ({
            country: item.market,
            total: item.revenue,
            percentageGrowth: item.growth,
          })),
          talentRevenue: talentSalesByMarket.map((item) => ({
            country: item.market,
            total: item.revenue,
            percentageGrowth: item.growth,
          })),
          revenuePerUser: revenuePerUserByMarket.map((item) => ({
            country: item.market,
            total: item.revenuePerUser,
            percentageGrowth: item.growth,
          })),
        },

        // Additional calculated metrics
        averageRevenuePerUser: totalUsers > 0 ? totalRevenue / totalUsers : 0,
      };

      console.log("Revenue response:", response);
      console.log("=== Revenue Service End ===");
      return response;
    } catch (error) {
      console.error("=== Revenue Service Error ===", error);
      return {
        totalRevenue: 0,
        totalRevenueGrowth: "0%",
        totalAdSales: 0,
        totalAdSalesGrowth: "0%",
        totalCatalogueSales: 0,
        totalCatalogueSalesGrowth: "0%",
        totalTalentSales: 0,
        totalTalentSalesGrowth: "0%",
        totalUsers: 0,
        country: country || "all",
        dateRange: {
          startDate: "",
          endDate: "",
          previousStartDate: "",
          previousEndDate: ""
        },
        market: {
          totalRevenue: [],
          adsRevenue: [],
          catalogueRevenue: [],
          talentRevenue: [],
          revenuePerUser: [],
        },
        averageRevenuePerUser: 0,
        error: error.message,
      };
    }
  }

  // UPDATED: Now uses countries table for ads and catalog, keeps JSON parsing for total revenue
  private static async getRevenueByMarket(
    entityManager: EntityManager,
    referenceType: string | null,
    start: Date,
    end: Date,
    prevStart: Date,
    prevEnd: Date
  ) {
    try {
      let currentQuery: string;
      let previousQuery: string;

      if (referenceType === ReferenceType.ADS) {
        // Ads revenue - Using countries table (matching dashboard)
        currentQuery = `
          SELECT 
            c.name as market,
            c.flag as flag,
            c.iso_code as countryCode,
            COALESCE(SUM(t.amount), 0) as revenue,
            COUNT(t.id) as transactionCount
          FROM transactions t
          INNER JOIN countries c ON t.country_id = c.id
          WHERE t.reference_type = 'ads'
          AND t.country_id IS NOT NULL
          AND t.created_at BETWEEN ? AND ?
          GROUP BY c.name, c.flag, c.iso_code
          ORDER BY revenue DESC
          LIMIT 10
        `;

        previousQuery = `
          SELECT 
            c.name as market,
            COALESCE(SUM(t.amount), 0) as revenue
          FROM transactions t
          INNER JOIN countries c ON t.country_id = c.id
          WHERE t.reference_type = 'ads'
          AND t.country_id IS NOT NULL
          AND t.created_at BETWEEN ? AND ?
          GROUP BY c.name
        `;
      } else if (referenceType === ReferenceType.CATALOG) {
        // Catalog orders - Using countries table (matching dashboard)
        currentQuery = `
          SELECT 
            c.name as market,
            c.flag as flag,
            c.iso_code as countryCode,
            COALESCE(SUM(t.amount), 0) as revenue,
            COUNT(t.id) as transactionCount
          FROM transactions t
          INNER JOIN countries c ON t.country_id = c.id
          WHERE t.reference_type = 'catalog'
          AND t.country_id IS NOT NULL
          AND t.created_at BETWEEN ? AND ?
          GROUP BY c.name, c.flag, c.iso_code
          ORDER BY revenue DESC
          LIMIT 10
        `;

        previousQuery = `
          SELECT 
            c.name as market,
            COALESCE(SUM(t.amount), 0) as revenue
          FROM transactions t
          INNER JOIN countries c ON t.country_id = c.id
          WHERE t.reference_type = 'catalog'
          AND t.country_id IS NOT NULL
          AND t.created_at BETWEEN ? AND ?
          GROUP BY c.name
        `;
      } else {
        // Total revenue - Using countries table (matching dashboard approach)
        currentQuery = `
          SELECT 
            c.name as market,
            c.flag as flag,
            c.iso_code as countryCode,
            COALESCE(SUM(t.amount), 0) as revenue,
            COUNT(t.id) as transactionCount
          FROM transactions t
          INNER JOIN countries c ON t.country_id = c.id
          WHERE t.country_id IS NOT NULL
          AND t.created_at BETWEEN ? AND ?
          GROUP BY c.name, c.flag, c.iso_code
          ORDER BY revenue DESC
          LIMIT 10
        `;

        previousQuery = `
          SELECT 
            c.name as market,
            COALESCE(SUM(t.amount), 0) as revenue
          FROM transactions t
          INNER JOIN countries c ON t.country_id = c.id
          WHERE t.country_id IS NOT NULL
          AND t.created_at BETWEEN ? AND ?
          GROUP BY c.name
        `;
      }

      const currentParams: unknown[] = [start, end];
      const previousParams: unknown[] = [prevStart, prevEnd];

      const [currentResults, previousResults] = await Promise.all([
        entityManager.query(currentQuery, currentParams),
        entityManager.query(previousQuery, previousParams)
      ]);

      // Create a map of previous results for easy lookup
      const previousRevenueMap = new Map<string, number>();
      previousResults.forEach((item: any) => {
        previousRevenueMap.set(item.market, parseFloat(item.revenue) || 0);
      });

      console.log(
        `Revenue by market results for ${referenceType || "all"}:`,
        JSON.stringify(currentResults, null, 2)
      );

      // Handle case where no market data exists for catalog
      if (currentResults.length === 0 && referenceType === ReferenceType.CATALOG) {
        const orphanTransactionsQuery = `
            SELECT 
              COALESCE(SUM(t.amount), 0) as revenue,
              COUNT(t.id) as transactionCount
            FROM transactions t
            WHERE t.reference_type = 'catalog'
            AND t.created_at BETWEEN ? AND ?
            AND t.country_id IS NULL
          `;

        const orphanResults = await entityManager.query(orphanTransactionsQuery, [start, end]);
        
        if (orphanResults[0] && parseFloat(orphanResults[0].revenue) > 0) {
          return [
            {
              market: "Unknown Market",
              flag: "🌍",
              countryCode: "XX",
              revenue: parseFloat(orphanResults[0].revenue) || 0,
              transactionCount: parseInt(orphanResults[0].transactionCount) || 0,
              formattedRevenue: this.formatCurrency(parseFloat(orphanResults[0].revenue) || 0),
              growth: "0%", // No previous data for unknown market
            },
          ];
        }
      }

      return currentResults.map((item: any) => {
        const currentRevenue = parseFloat(item.revenue) || 0;
        const previousRevenue = previousRevenueMap.get(item.market) || 0;
        
        return {
          market: item.market,
          flag: item.flag || "🌍",
          countryCode: item.countryCode || "XX",
          revenue: currentRevenue,
          transactionCount: parseInt(item.transactionCount) || 0,
          formattedRevenue: this.formatCurrency(currentRevenue),
          growth: this.calculateGrowthPercentage(currentRevenue, previousRevenue),
        };
      });
    } catch (error) {
      console.error(`Error in getRevenueByMarket for ${referenceType}:`, error);
      return [];
    }
  }

  // Talent sales by market - Keep original logic as it uses milestones table
  private static async getTalentSalesByMarket(
    entityManager: EntityManager,
    start: Date,
    end: Date,
    prevStart: Date,
    prevEnd: Date
  ) {
    try {
      // Current period query - matching dashboard service exactly
      const currentQuery = `
        SELECT 
          JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) as market,
          JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.flag')) as flag,
          JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.isoCode')) as countryCode,
          COALESCE(SUM(CAST(m.platform_fees AS DECIMAL(10,2))), 0) as revenue,
          COUNT(m.id) as milestoneCount
        FROM milestones m
        INNER JOIN jobs j ON m.job_id = j.id
        INNER JOIN user u ON j.author_id = u.id
        WHERE JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) IS NOT NULL
        AND JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) != ''
        AND m.platform_fees IS NOT NULL
        AND m.platform_fees != ''
        AND m.created_at BETWEEN ? AND ?
        GROUP BY JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name'))
        ORDER BY revenue DESC
        LIMIT 10
      `;

      // Previous period query
      const previousQuery = `
        SELECT 
          JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) as market,
          COALESCE(SUM(CAST(m.platform_fees AS DECIMAL(10,2))), 0) as revenue
        FROM milestones m
        INNER JOIN jobs j ON m.job_id = j.id
        INNER JOIN user u ON j.author_id = u.id
        WHERE JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) IS NOT NULL
        AND JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) != ''
        AND m.platform_fees IS NOT NULL
        AND m.platform_fees != ''
        AND m.created_at BETWEEN ? AND ?
        GROUP BY JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name'))
      `;

      const [currentResults, previousResults] = await Promise.all([
        entityManager.query(currentQuery, [start, end]),
        entityManager.query(previousQuery, [prevStart, prevEnd])
      ]);

      // Create a map of previous results for easy lookup
      const previousRevenueMap = new Map<string, number>();
      previousResults.forEach((item: any) => {
        previousRevenueMap.set(item.market, parseFloat(item.revenue) || 0);
      });

      console.log("Talent sales by market results:", JSON.stringify(currentResults, null, 2));

      return currentResults.map((item: any) => {
        const currentRevenue = parseFloat(item.revenue) || 0;
        const previousRevenue = previousRevenueMap.get(item.market) || 0;
        
        return {
          market: item.market,
          flag: item.flag || "🌍",  
          countryCode: item.countryCode || "XX",
          revenue: currentRevenue,
          transactionCount: parseInt(item.milestoneCount) || 0,
          formattedRevenue: this.formatCurrency(currentRevenue),
          growth: this.calculateGrowthPercentage(currentRevenue, previousRevenue),
        };
      });
    } catch (error) {
      console.error("Error in getTalentSalesByMarket:", error);
      return [];
    }
  }

  private static async getRevenuePerUserByMarket(
    entityManager: EntityManager,
    start: Date,
    end: Date,
    prevStart: Date,
    prevEnd: Date
  ) {
    try {
      // Current period query - Keep original logic as it uses user country data
      const currentQuery = `
          SELECT 
            JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) as market,
            JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.flag')) as flag,
            JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.isoCode')) as countryCode,
            COUNT(DISTINCT u.id) as userCount,
            COALESCE(SUM(t.amount), 0) as totalRevenue,
            CASE 
              WHEN COUNT(DISTINCT u.id) > 0 THEN COALESCE(SUM(t.amount), 0) / COUNT(DISTINCT u.id)
              ELSE 0 
            END as revenuePerUser
          FROM user u
          LEFT JOIN transactions t ON u.id = t.user_id
            AND t.created_at BETWEEN ? AND ?
          WHERE JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) IS NOT NULL
          GROUP BY JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name'))
          HAVING userCount > 0
          ORDER BY revenuePerUser DESC
          LIMIT 20
        `;

      // Previous period query
      const previousQuery = `
          SELECT 
            JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) as market,
            COUNT(DISTINCT u.id) as userCount,
            COALESCE(SUM(t.amount), 0) as totalRevenue,
            CASE 
              WHEN COUNT(DISTINCT u.id) > 0 THEN COALESCE(SUM(t.amount), 0) / COUNT(DISTINCT u.id)
              ELSE 0 
            END as revenuePerUser
          FROM user u
          LEFT JOIN transactions t ON u.id = t.user_id
            AND t.created_at BETWEEN ? AND ?
          WHERE JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) IS NOT NULL
          GROUP BY JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name'))
          HAVING userCount > 0
        `;

      const [currentResults, previousResults] = await Promise.all([
        entityManager.query(currentQuery, [start, end]),
        entityManager.query(previousQuery, [prevStart, prevEnd])
      ]);

      // Create a map of previous results for easy lookup
      const previousRevenuePerUserMap = new Map<string, number>();
      previousResults.forEach((item: any) => {
        previousRevenuePerUserMap.set(item.market, parseFloat(item.revenuePerUser) || 0);
      });

      return currentResults.map((item: any) => {
        const currentRevenuePerUser = parseFloat(item.revenuePerUser) || 0;
        const previousRevenuePerUser = previousRevenuePerUserMap.get(item.market) || 0;
        
        return {
          market: item.market,
          flag: item.flag || "🌍",
          countryCode: item.countryCode || "XX",
          userCount: parseInt(item.userCount) || 0,
          totalRevenue: parseFloat(item.totalRevenue) || 0,
          revenuePerUser: currentRevenuePerUser,
          formattedRevenuePerUser: this.formatCurrency(currentRevenuePerUser),
          growth: this.calculateGrowthPercentage(currentRevenuePerUser, previousRevenuePerUser),
        };
      });
    } catch (error) {
      console.error("Error in getRevenuePerUserByMarket:", error);
      return [];
    }
  }

  private static formatCurrency(amount: number): string {
    if (amount >= 1000000) {
      return `${(amount / 1000000).toFixed(1)}M`;
    } else if (amount >= 1000) {
      return `${(amount / 1000).toFixed(1)}K`;
    } else {
      return `${amount.toFixed(0)}`;
    }
  }

  private static calculateGrowthPercentage(
    current: number,
    previous: number
  ): string {
    // Handle edge cases
    if (previous === 0) {
      return current > 0 ? "+100%" : "0%";
    }
    
    // Handle negative previous values (debt/losses)
    const growth = ((current - previous) / Math.abs(previous)) * 100;
    
    // Round very small changes to 0%
    if (Math.abs(growth) < 0.1) {
      return "0%";
    }
    
    // Handle extreme growth cases
    if (growth > 999) {
      return "+999%";
    }
    if (growth < -99) {
      return "-99%";
    }
    
    // Format with + sign for positive growth
    const roundedGrowth = Math.round(growth);
    return `${roundedGrowth > 0 ? "+" : ""}${roundedGrowth}%`;
  }
}

export default AdminService;