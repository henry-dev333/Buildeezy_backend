// domain/advertisement/userCounts.service.ts
import { EntityManager, In } from 'typeorm';
import { User, USER_TYPE } from '../../database/entity/User';
import { SpecialistAdditionalInfo } from '../../database/entity/SpecialistAdditionalInfo';
import { ContractorAdditionalInfo } from '../../database/entity/ContractorAdditionalInfo';
import { VendorAdditionalInfo } from '../../database/entity/VendorAdditionalInfo';

export interface UserCountsRequest {
  audienceTypes: string[];
  professionalTypes?: string[];
  country?: string;
}

export class UserCountsService {
  // Map frontend audience types to database user types
  private static readonly AUDIENCE_TYPE_MAPPING: Record<string, USER_TYPE> = {
    'client': USER_TYPE.CLIENT,
    'contractor': USER_TYPE.CONTRACTER,
    'specialist': USER_TYPE.SPECIALIST,
    'vendor': USER_TYPE.VENDOR,
  };

  static async getUserCounts(
    entityManager: EntityManager,
    request: UserCountsRequest
  ) {
    const { audienceTypes, professionalTypes, country } = request;

    // Convert audience types to database user types
    const userTypes = audienceTypes
      .map(type => this.AUDIENCE_TYPE_MAPPING[type])
      .filter(Boolean);

    if (userTypes.length === 0) {
      throw new Error('Invalid audience types provided');
    }

    try {
      // For clients, we don't need professional type filtering since they only have one category
      const isClientOnly = userTypes.length === 1 && userTypes.includes(USER_TYPE.CLIENT);
      
      let totalCount = 0;
      const byType: Record<string, number> = {};
      const byProfession: Record<string, number> = {};
      const countryData: Array<{ 
        countryName: string; 
        countryCode: string; 
        userCount: string | number; 
        userType: string 
      }> = [];

      // Process each user type separately
      for (const userType of userTypes) {
        const reverseMapping = Object.fromEntries(
          Object.entries(this.AUDIENCE_TYPE_MAPPING).map(([k, v]) => [v, k])
        );
        const audienceTypeName = reverseMapping[userType];

        if (userType === USER_TYPE.CLIENT) {
          // For clients, simple query since they don't have categories
          const clientQuery = entityManager
            .getRepository(User)
            .createQueryBuilder('user')
            .where('user.userType = :userType', { userType });

          // Add country filter if specified
          if (country && country !== 'all') {
            clientQuery.andWhere("JSON_EXTRACT(user.country, '$.name') = :country", { country });
          }

          const clientCount = await clientQuery.getCount();
          totalCount += clientCount;
          byType[audienceTypeName] = clientCount;

          // Get country data for clients
          if (!country || country === 'all') {
            const clientCountryQuery = entityManager
              .getRepository(User)
              .createQueryBuilder('user')
              .select("JSON_EXTRACT(user.country, '$.name')", 'countryName')
              .addSelect("JSON_EXTRACT(user.country, '$.isoCode')", 'countryCode')
              .addSelect('COUNT(user.id)', 'userCount')
              .addSelect(':userType', 'userType')
              .where('user.userType = :userType', { userType })
              .andWhere("JSON_EXTRACT(user.country, '$.name') IS NOT NULL")
              .groupBy("JSON_EXTRACT(user.country, '$.name')")
              .addGroupBy("JSON_EXTRACT(user.country, '$.isoCode')")
              .setParameter('userType', audienceTypeName);

            const clientCountryResults = await clientCountryQuery.getRawMany();
            countryData.push(...clientCountryResults);
          }

        } else {
          // For other user types, query with their additional info tables
          const { query, countryQuery } = this.buildQueryForUserType(
            entityManager, 
            userType, 
            professionalTypes, 
            country,
            audienceTypeName
          );

          const userCount = await query.getCount();
          totalCount += userCount;
          byType[audienceTypeName] = userCount;

          // Get country data
          if (!country || country === 'all') {
            const userCountryResults = await countryQuery.getRawMany();
            countryData.push(...userCountryResults);
          }

          // Get profession counts if professional types are specified
          if (professionalTypes && professionalTypes.length > 0) {
            const professionCounts = await this.getProfessionCountsForUserType(
              entityManager,
              userType,
              professionalTypes,
              country
            );
            
            // Merge profession counts
            Object.entries(professionCounts).forEach(([profession, count]) => {
              byProfession[profession] = (byProfession[profession] || 0) + count;
            });
          }
        }
      }

      // Process country data to get unique countries with total counts
      const countryMap = new Map<string, { name: string; code: string; count: number }>();
      
      countryData.forEach(row => {
        const key = row.countryName;
        const userCount = typeof row.userCount === 'string' ? parseInt(row.userCount, 10) : row.userCount;
        
        if (countryMap.has(key)) {
          const existing = countryMap.get(key)!;
          existing.count += userCount;
        } else {
          countryMap.set(key, {
            name: row.countryName,
            code: row.countryCode || row.countryName.substring(0, 2).toUpperCase(),
            count: userCount,
          });
        }
      });

      const availableCountries = Array.from(countryMap.values())
        .filter(country => country.count > 0)
        .sort((a, b) => b.count - a.count)
        .map(country => ({
          name: country.name,
          code: country.code,
          userCount: country.count,
        }));

      return {
        total: totalCount,
        byType,
        byProfession,
        availableCountries,
        selectedCountry: country || null,
      };

    } catch (error) {
      console.error('Error in getUserCounts:', error);
      throw new Error(`Failed to get user counts: ${error.message}`);
    }
  }

  private static buildQueryForUserType(
    entityManager: EntityManager,
    userType: USER_TYPE,
    professionalTypes: string[] | undefined,
    country: string | undefined,
    audienceTypeName: string
  ) {
    let additionalInfoEntity: any;
    let additionalInfoAlias: string;

    // Determine which additional info table to use
    switch (userType) {
      case USER_TYPE.SPECIALIST:
        additionalInfoEntity = SpecialistAdditionalInfo;
        additionalInfoAlias = 'specialistInfo';
        break;
      case USER_TYPE.CONTRACTER:
        additionalInfoEntity = ContractorAdditionalInfo;
        additionalInfoAlias = 'contractorInfo';
        break;
      case USER_TYPE.VENDOR:
        additionalInfoEntity = VendorAdditionalInfo;
        additionalInfoAlias = 'vendorInfo';
        break;
      default:
        throw new Error(`Unsupported user type: ${userType}`);
    }

    // Build main query
    const query = entityManager
      .getRepository(User)
      .createQueryBuilder('user')
      .leftJoin(additionalInfoEntity, additionalInfoAlias, `${additionalInfoAlias}.userId = user.id`)
      .where('user.userType = :userType', { userType });

    // Add country filter if specified
    if (country && country !== 'all') {
      query.andWhere("JSON_EXTRACT(user.country, '$.name') = :country", { country });
    }

    // Add professional type filter if specified
    if (professionalTypes && professionalTypes.length > 0) {
      const categoryConditions = professionalTypes.map((_, index) => 
        `${additionalInfoAlias}.category = :profType${index}`
      ).join(' OR ');
      
      if (categoryConditions) {
        query.andWhere(`(${categoryConditions})`);
        
        // Add parameters for each professional type
        professionalTypes.forEach((profType, index) => {
          query.setParameter(`profType${index}`, profType);
        });
      }
    }

    // Build country query
    const countryQuery = entityManager
      .getRepository(User)
      .createQueryBuilder('user')
      .leftJoin(additionalInfoEntity, additionalInfoAlias, `${additionalInfoAlias}.userId = user.id`)
      .select("JSON_EXTRACT(user.country, '$.name')", 'countryName')
      .addSelect("JSON_EXTRACT(user.country, '$.isoCode')", 'countryCode')
      .addSelect('COUNT(user.id)', 'userCount')
      .addSelect(':userType', 'userType')
      .where('user.userType = :userType', { userType })
      .andWhere("JSON_EXTRACT(user.country, '$.name') IS NOT NULL")
      .groupBy("JSON_EXTRACT(user.country, '$.name')")
      .addGroupBy("JSON_EXTRACT(user.country, '$.isoCode')")
      .setParameter('userType', audienceTypeName);

    // Add professional type filter to country query if specified
    if (professionalTypes && professionalTypes.length > 0) {
      const categoryConditions = professionalTypes.map((_, index) => 
        `${additionalInfoAlias}.category = :profType${index}`
      ).join(' OR ');
      
      if (categoryConditions) {
        countryQuery.andWhere(`(${categoryConditions})`);
        
        professionalTypes.forEach((profType, index) => {
          countryQuery.setParameter(`profType${index}`, profType);
        });
      }
    }

    return { query, countryQuery };
  }

  private static async getProfessionCountsForUserType(
    entityManager: EntityManager,
    userType: USER_TYPE,
    professionalTypes: string[],
    country: string | undefined
  ): Promise<Record<string, number>> {
    let additionalInfoEntity: any;
    let additionalInfoAlias: string;

    switch (userType) {
      case USER_TYPE.SPECIALIST:
        additionalInfoEntity = SpecialistAdditionalInfo;
        additionalInfoAlias = 'specialistInfo';
        break;
      case USER_TYPE.CONTRACTER:
        additionalInfoEntity = ContractorAdditionalInfo;
        additionalInfoAlias = 'contractorInfo';
        break;
      case USER_TYPE.VENDOR:
        additionalInfoEntity = VendorAdditionalInfo;
        additionalInfoAlias = 'vendorInfo';
        break;
      default:
        return {};
    }

    const professionCounts: Record<string, number> = {};

    for (const profType of professionalTypes) {
      const query = entityManager
        .getRepository(User)
        .createQueryBuilder('user')
        .leftJoin(additionalInfoEntity, additionalInfoAlias, `${additionalInfoAlias}.userId = user.id`)
        .where('user.userType = :userType', { userType })
        .andWhere(`${additionalInfoAlias}.category = :profType`, { profType });

      if (country && country !== 'all') {
        query.andWhere("JSON_EXTRACT(user.country, '$.name') = :country", { country });
      }

      const count = await query.getCount();
      if (count > 0) {
        professionCounts[profType] = count;
      }
    }

    return professionCounts;
  }

  // Get professional types available for selected audience types
  static async getAvailableProfessionalTypes(
    entityManager: EntityManager,
    audienceTypes: string[],
    country?: string
  ) {
    const userTypes = audienceTypes
      .map(type => this.AUDIENCE_TYPE_MAPPING[type])
      .filter(Boolean);

    if (userTypes.length === 0) {
      return [];
    }

    try {
      const professionalTypeCounts: Record<string, number> = {};

      for (const userType of userTypes) {
        // Skip clients as they don't have categories
        if (userType === USER_TYPE.CLIENT) {
          continue;
        }

        let additionalInfoEntity: any;
        let additionalInfoAlias: string;

        switch (userType) {
          case USER_TYPE.SPECIALIST:
            additionalInfoEntity = SpecialistAdditionalInfo;
            additionalInfoAlias = 'specialistInfo';
            break;
          case USER_TYPE.CONTRACTER:
            additionalInfoEntity = ContractorAdditionalInfo;
            additionalInfoAlias = 'contractorInfo';
            break;
          case USER_TYPE.VENDOR:
            additionalInfoEntity = VendorAdditionalInfo;
            additionalInfoAlias = 'vendorInfo';
            break;
          default:
            continue;
        }

        const query = entityManager
          .getRepository(User)
          .createQueryBuilder('user')
          .leftJoin(additionalInfoEntity, additionalInfoAlias, `${additionalInfoAlias}.userId = user.id`)
          .select(`${additionalInfoAlias}.category`, 'category')
          .addSelect('COUNT(user.id)', 'count')
          .where('user.userType = :userType', { userType })
          .andWhere(`${additionalInfoAlias}.category IS NOT NULL`)
          .groupBy(`${additionalInfoAlias}.category`);

        if (country && country !== 'all') {
          query.andWhere("JSON_EXTRACT(user.country, '$.name') = :country", { country });
        }

        const results = await query.getRawMany();

        results.forEach(row => {
          if (row.category) {
            const count = typeof row.count === 'string' ? parseInt(row.count, 10) : row.count;
            professionalTypeCounts[row.category] = (professionalTypeCounts[row.category] || 0) + count;
          }
        });
      }

      // Convert to array and sort by count
      return Object.entries(professionalTypeCounts)
        .map(([name, count]) => ({
          id: name,
          name,
          userCount: count,
        }))
        .sort((a, b) => b.userCount - a.userCount);

    } catch (error) {
      console.error('Error in getAvailableProfessionalTypes:', error);
      throw new Error(`Failed to get professional types: ${error.message}`);
    }
  }

  // Get summary statistics for dashboard
  static async getUserCountsSummary(
    entityManager: EntityManager,
    country?: string
  ) {
    const userTypes = Object.values(this.AUDIENCE_TYPE_MAPPING);

    try {
      let totalUsers = 0;
      const byUserType: Record<string, number> = {};

      const reverseMapping = Object.fromEntries(
        Object.entries(this.AUDIENCE_TYPE_MAPPING).map(([k, v]) => [v, k])
      );

      // Get counts for each user type
      for (const userType of userTypes) {
        const query = entityManager
          .getRepository(User)
          .createQueryBuilder('user')
          .where('user.userType = :userType', { userType });

        if (country && country !== 'all') {
          query.andWhere("JSON_EXTRACT(user.country, '$.name') = :country", { country });
        }

        const count = await query.getCount();
        totalUsers += count;

        const audienceType = reverseMapping[userType];
        if (audienceType) {
          byUserType[audienceType] = count;
        }
      }

      // Top countries (if not filtering by country)
      const topCountries: Array<{ name: string; count: number }> = [];
      if (!country || country === 'all') {
        const countryQuery = entityManager
          .getRepository(User)
          .createQueryBuilder('user')
          .select("JSON_EXTRACT(user.country, '$.name')", 'countryName')
          .addSelect('COUNT(user.id)', 'count')
          .where('user.userType IN (:...userTypes)', { userTypes })
          .andWhere("JSON_EXTRACT(user.country, '$.name') IS NOT NULL")
          .groupBy("JSON_EXTRACT(user.country, '$.name')")
          .orderBy('count', 'DESC')
          .limit(10);

        const countryResults = await countryQuery.getRawMany();
        topCountries.push(...countryResults.map(row => ({
          name: row.countryName,
          count: typeof row.count === 'string' ? parseInt(row.count, 10) : row.count,
        })));
      }

      // Top professions (simplified - would need more complex logic for real data)
      const topProfessions: Array<{ name: string; count: number }> = [];

      return {
        totalUsers,
        byUserType,
        topCountries,
        topProfessions,
      };

    } catch (error) {
      console.error('Error in getUserCountsSummary:', error);
      throw new Error(`Failed to get user summary: ${error.message}`);
    }
  }
}