import { EntityManager } from "typeorm";
import { Transaction, ReferenceType } from "../../database/entity/Transaction";
import { User, USER_TYPE } from "../../database/entity/User";

export function dashboardData({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async (
    countryFilter?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<{
    totalRevenue: number;
    totalUsers: number;
    totalAdsRevenue: number;
    totalCatalogOrders: number;
    totalTalentSales: number;
    country: string;
    market: {
      totalRevenue: {
        country: string;
        total: number;
        percentageGrowth: string;
      }[];
      adsRevenue: {
        country: string;
        total: number;
        percentageGrowth: string;
      }[];
      totalUsers: {
        country: string;
        total: number;
        percentageGrowth: string;
      }[];
      catalogOrders: {
        country: string;
        total: number;
        percentageGrowth: string;
      }[];
      talentSales: {
        country: string;
        total: number;
        percentageGrowth: string;
      }[];
    };
  }> => {
    console.log("=== Dashboard Service Start ===");

    function getStartOfDay(date: Date) {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
    }
    
    function getEndOfDay(date: Date) {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
    }

    let start: Date;
    let end: Date;

    
    if (!startDate || !endDate) {
      // default last 30 days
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

    // Helper to calculate percentage growth
    const calculatePercentageGrowth = (current: number, previous: number): string => {
      if (previous === 0) return current > 0 ? "+100%" : "0%";
      const growth = ((current - previous) / Math.abs(previous)) * 100;
      return `${growth > 0 ? "+" : ""}${Math.round(growth)}%`;
    };

    // Fetch aggregated data for current period
    const totalRevenueResult = await entityManager
      .getRepository(Transaction)
      .createQueryBuilder("transaction")
      .select("SUM(transaction.amount)", "total")
      .where("transaction.created_at BETWEEN :start AND :end", { start, end })
      .getRawOne();
    const totalRevenue = parseFloat(totalRevenueResult.total || "0");

    const totalAdsRevenueResult = await entityManager
      .getRepository(Transaction)
      .createQueryBuilder("transaction")
      .select("SUM(transaction.amount)", "total")
      .where("transaction.referenceType = :referenceType", {
        referenceType: ReferenceType.ADS,
      })
      .andWhere("transaction.created_at BETWEEN :start AND :end", { start, end })
      .getRawOne();
    const totalAdsRevenue = parseFloat(totalAdsRevenueResult.total || "0");

    // Add talent sales total query - Platform fees from milestones
    const totalTalentSalesResult = await entityManager
      .createQueryBuilder()
      .select("SUM(CAST(milestones.platformFees AS DECIMAL(10,2)))", "total")
      .from("milestones", "milestones")
      .where("milestones.platformFees IS NOT NULL")
      .andWhere("milestones.platformFees != ''")
      .andWhere("milestones.createdAt BETWEEN :start AND :end", { start, end })
      .getRawOne();
    const totalTalentSales = parseFloat(totalTalentSalesResult.total || "0");

    const totalUsers = await entityManager
      .getRepository(User)
      .createQueryBuilder("user")
      .where("user.userType != :adminType", { adminType: USER_TYPE.ADMIN })
      .andWhere("user.created_at BETWEEN :start AND :end", { start, end })
      .getCount();

    const totalCatalogOrders = await entityManager
      .getRepository(Transaction)
      .createQueryBuilder("transaction")
      .where("transaction.referenceType = :referenceType", {
        referenceType: ReferenceType.CATALOG,
      })
      .andWhere("transaction.created_at BETWEEN :start AND :end", { start, end })
      .getCount();


    // Query for market data (current and previous periods) - Updated to use countries table
    const [
      revenueByCountry,
      adsRevenueByCountry,
      usersByCountry,
      catalogOrdersByCountry,
      talentSalesByCountry,
      lastRevenueByCountry,
      lastAdsRevenueByCountry,
      lastUsersByCountry,
      lastCatalogOrdersByCountry,
      lastTalentSalesByCountry,
    ] = await Promise.all([
      // Revenue by country current - Using countries table
      entityManager.query(
        `
        SELECT 
          c.name as country,
          SUM(t.amount) as total
        FROM transactions t
        INNER JOIN countries c ON t.country_id = c.id
        WHERE t.country_id IS NOT NULL
        AND t.created_at BETWEEN ? AND ?
        GROUP BY c.name
        ORDER BY total DESC
        LIMIT 10
        `,
        [start, end]
      ),

      // Ads revenue current - Using countries table
      entityManager.query(
        `
        SELECT 
          c.name as country,
          SUM(t.amount) as total
        FROM transactions t
        INNER JOIN countries c ON t.country_id = c.id
        WHERE t.reference_type = 'ads'
        AND t.country_id IS NOT NULL
        AND t.created_at BETWEEN ? AND ?
        GROUP BY c.name
        ORDER BY total DESC
        LIMIT 10
        `,
        [start, end]
      ),

      // Users by country current - Keep original JSON parsing
      entityManager.query(
        `
        SELECT 
          JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) as country,
          COUNT(u.id) as total
        FROM user u
        WHERE u.user_type != 'admin'
        AND JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) IS NOT NULL
        AND u.created_at BETWEEN ? AND ?
        GROUP BY JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name'))
        ORDER BY total DESC
        LIMIT 10
        `,
        [start, end]
      ),

      // Catalog orders current - Using countries table
      entityManager.query(
        `
        SELECT 
          c.name as country,
          COUNT(t.id) as total
        FROM transactions t
        INNER JOIN countries c ON t.country_id = c.id
        WHERE t.reference_type = 'catalog'
        AND t.country_id IS NOT NULL
        AND t.created_at BETWEEN ? AND ?
        GROUP BY c.name
        ORDER BY total DESC
        LIMIT 10
        `,
        [start, end]
      ),

      // Talent sales current - Platform fees from milestones by country (keep original)
      entityManager.query(
        `
        SELECT 
          JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) as country,
          SUM(CAST(m.platform_fees AS DECIMAL(10,2))) as total
        FROM milestones m
        INNER JOIN jobs j ON m.job_id = j.id
        INNER JOIN user u ON j.author_id = u.id
        WHERE JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) IS NOT NULL
        AND m.platform_fees IS NOT NULL
        AND m.platform_fees != ''
        AND m.created_at BETWEEN ? AND ?
        GROUP BY JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name'))
        ORDER BY total DESC
        LIMIT 10
        `,
        [start, end]
      ),

      // Revenue by country previous - Using countries table
      entityManager.query(
        `
        SELECT 
          c.name as country,
          SUM(t.amount) as total
        FROM transactions t
        INNER JOIN countries c ON t.country_id = c.id
        WHERE t.country_id IS NOT NULL
        AND t.created_at BETWEEN ? AND ?
        GROUP BY c.name
        `,
        [prevStart, prevEnd]
      ),

      // Ads revenue previous - Using countries table
      entityManager.query(
        `
        SELECT 
          c.name as country,
          SUM(t.amount) as total
        FROM transactions t
        INNER JOIN countries c ON t.country_id = c.id
        WHERE t.reference_type = 'ads'
        AND t.country_id IS NOT NULL
        AND t.created_at BETWEEN ? AND ?
        GROUP BY c.name
        `,
        [prevStart, prevEnd]
      ),

      // Users by country previous - Keep original JSON parsing
      entityManager.query(
        `
        SELECT 
          JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) as country,
          COUNT(u.id) as total
        FROM user u
        WHERE u.user_type != 'admin'
        AND JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) IS NOT NULL
        AND u.created_at BETWEEN ? AND ?
        GROUP BY JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name'))
        `,
        [prevStart, prevEnd]
      ),

      // Catalog orders previous - Using countries table
      entityManager.query(
        `
        SELECT 
          c.name as country,
          COUNT(t.id) as total
        FROM transactions t
        INNER JOIN countries c ON t.country_id = c.id
        WHERE t.reference_type = 'catalog'
        AND t.country_id IS NOT NULL
        AND t.created_at BETWEEN ? AND ?
        GROUP BY c.name
        `,
        [prevStart, prevEnd]
      ),

      // Talent sales previous - Platform fees from milestones by country (keep original)
      entityManager.query(
        `
        SELECT 
          JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) as country,
          SUM(CAST(m.platform_fees AS DECIMAL(10,2))) as total
        FROM milestones m
        INNER JOIN jobs j ON m.job_id = j.id
        INNER JOIN user u ON j.author_id = u.id
        WHERE JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) IS NOT NULL
        AND m.platform_fees IS NOT NULL
        AND m.platform_fees != ''
        AND m.created_at BETWEEN ? AND ?
        GROUP BY JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name'))
        `,
        [prevStart, prevEnd]
      ),
    ]);

    // Function to format market data with growth %
    const formatMarketData = (
      currentData: { country: string; total: number }[],
      previousData: { country: string; total: number }[]
    ) => {
      return currentData.map((entry) => {
        const lastEntry = previousData.find(
          (prev) => prev.country === entry.country
        ) || { total: 0 };

        return {
          country: entry.country,
          total: parseFloat(String(entry.total || "0")),
          percentageGrowth: calculatePercentageGrowth(
            parseFloat(String(entry.total || "0")),
            parseFloat(String(lastEntry.total || "0"))
          ),
        };
      });
    };

    // Prepare market data with percentage growth
    const market = {
      totalRevenue: formatMarketData(revenueByCountry, lastRevenueByCountry),
      adsRevenue: formatMarketData(adsRevenueByCountry, lastAdsRevenueByCountry),
      totalUsers: formatMarketData(usersByCountry, lastUsersByCountry),
      catalogOrders: formatMarketData(catalogOrdersByCountry, lastCatalogOrdersByCountry),
      talentSales: formatMarketData(talentSalesByCountry, lastTalentSalesByCountry),
    };

    // Optional: Filter by country if provided
    const country = countryFilter;

    return {
      totalRevenue,
      totalUsers,
      totalAdsRevenue,
      totalCatalogOrders,
      totalTalentSales,
      country,
      market,
    };
  };
}