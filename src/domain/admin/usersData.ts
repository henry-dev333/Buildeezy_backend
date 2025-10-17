import { EntityManager, In } from 'typeorm';
import { User, USER_TYPE } from '../../database/entity/User';

export function usersData({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async (countryFilter?: string): Promise<{
    totalUsers: number;
    totalClients: number;
    totalContractors: number;
    totalSpecialist: number;
    totalVendors: number;
    country: string;
    market: {
      totalUsers: {
        country: string | null;
        total: number;
        percentageGrowth: string;
      }[];
      totalClients: {
        country: string | null;
        total: number;
        percentageGrowth: string;
      }[];
      totalContractors: {
        country: string | null;
        total: number;
        percentageGrowth: string;
      }[];
      totalSpecialist: {
        country: string | null;
        total: number;
        percentageGrowth: string;
      }[];
      totalVendors: {
        country: string | null;
        total: number;
        percentageGrowth: string;
      }[];
    };
  }> => {
    const currentDate = new Date();
    const firstDayOfCurrentMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const lastDayOfCurrentMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    
    const firstDayOfLastMonth = new Date(firstDayOfCurrentMonth);
    firstDayOfLastMonth.setMonth(firstDayOfLastMonth.getMonth() - 1);
    const lastDayOfLastMonth = new Date(firstDayOfCurrentMonth);
    lastDayOfLastMonth.setDate(0);

    // Helper function for percentage growth calculation
    const calculatePercentageGrowth = (current: number, previous: number): string => {
      if (previous === 0) {
        return current > 0 ? '+∞%' : '0%';
      }
      const growth = ((current - previous) / Math.abs(previous)) * 100;
      return `${growth > 0 ? '+' : ''}${Math.round(growth)}%`;
    };

    // Query for total users count by type (including only specific user types)
    const totalUsersResult = await entityManager.getRepository(User).count({
      where: {
        userType: In([
          USER_TYPE.CLIENT,
          USER_TYPE.CONTRACTER,
          USER_TYPE.SPECIALIST,
          USER_TYPE.VENDOR,
        ]),
      },
    });

    // Queries for specific user types
    const totalClientsResult = await entityManager.getRepository(User).count({
      where: { userType: USER_TYPE.CLIENT },
    });
    const totalContractorsResult = await entityManager.getRepository(User).count({
      where: { userType: USER_TYPE.CONTRACTER },
    });
    const totalSpecialistResult = await entityManager.getRepository(User).count({
      where: { userType: USER_TYPE.SPECIALIST },
    });
    const totalVendorsResult = await entityManager.getRepository(User).count({
      where: { userType: USER_TYPE.VENDOR },
    });

    // Generic function to calculate market data for a given user type
    const getUserMarketData = async (userType?: USER_TYPE) => {
      // Get current month data - CUMULATIVE count up to end of current month
      const currentDataQuery = entityManager
        .getRepository(User)
        .createQueryBuilder('user')
        .select("JSON_EXTRACT(user.country, '$.name')", 'country')
        .addSelect('COUNT(user.id)', 'total')
        .where('user.createdAt <= :endOfCurrentMonth', { 
          endOfCurrentMonth: lastDayOfCurrentMonth 
        });

      if (userType) {
        currentDataQuery.andWhere('user.userType = :userType', { userType });
      }

      if (countryFilter) {
        currentDataQuery.andWhere("JSON_EXTRACT(user.country, '$.name') = :countryFilter", {
          countryFilter,
        });
      }

      const currentData = await currentDataQuery
        .groupBy("JSON_EXTRACT(user.country, '$.name')")
        .getRawMany();

      // Get previous month data - CUMULATIVE count up to end of last month
      const lastMonthDataQuery = entityManager
        .getRepository(User)
        .createQueryBuilder('user')
        .select("JSON_EXTRACT(user.country, '$.name')", 'country')
        .addSelect('COUNT(user.id)', 'total')
        .where('user.createdAt <= :endOfLastMonth', { 
          endOfLastMonth: lastDayOfLastMonth 
        });

      if (userType) {
        lastMonthDataQuery.andWhere('user.userType = :userType', { userType });
      }

      if (countryFilter) {
        lastMonthDataQuery.andWhere("JSON_EXTRACT(user.country, '$.name') = :countryFilter", {
          countryFilter,
        });
      }

      const lastMonthData = await lastMonthDataQuery
        .groupBy("JSON_EXTRACT(user.country, '$.name')")
        .getRawMany();

      // Calculate growth for each country
      return currentData.map((entry) => {
        const lastMonthEntry = lastMonthData.find((data) => data.country === entry.country) || { total: 0 };

        return {
          country: entry.country,
          total: parseInt(entry.total, 10),
          percentageGrowth: calculatePercentageGrowth(
            parseInt(entry.total, 10), 
            parseInt(lastMonthEntry.total, 10)
          ),
        };
      });
    };

    // Calculate market data for different user types
    const totalUsersMarket = await getUserMarketData();
    const totalClientsMarket = await getUserMarketData(USER_TYPE.CLIENT);
    const totalContractorsMarket = await getUserMarketData(USER_TYPE.CONTRACTER);
    const totalSpecialistMarket = await getUserMarketData(USER_TYPE.SPECIALIST);
    const totalVendorsMarket = await getUserMarketData(USER_TYPE.VENDOR);

    return {
      totalUsers: totalUsersResult,
      totalClients: totalClientsResult,
      totalContractors: totalContractorsResult,
      totalSpecialist: totalSpecialistResult,
      totalVendors: totalVendorsResult,
      country: countryFilter || 'all',
      market: {
        totalUsers: totalUsersMarket,
        totalClients: totalClientsMarket,
        totalContractors: totalContractorsMarket,
        totalSpecialist: totalSpecialistMarket,
        totalVendors: totalVendorsMarket,
      },
    };
  };
}