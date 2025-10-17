import { EntityManager } from "typeorm";
import { User, USER_TYPE } from "../../database/entity/User";

export function usersManagementData({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    page = 1,
    limit = 10,
    country,
    keyword,
  }: {
    page?: number;
    limit?: number;
    country?: string;
    keyword?: string;
  }): Promise<{
    total: number;
    totalPages: number;
    currentPage: number;
    users: {
      id: number;
      firstName: string;
      lastName: string | null;
      email: string;
      country: string | null;
      userType: string;
      status: number;
    }[];
  }> => {
    const allowedUserTypes = [
      USER_TYPE.CLIENT,
      USER_TYPE.CONTRACTER,
      USER_TYPE.SPECIALIST,
      USER_TYPE.VENDOR,
    ];
    const offset = (page - 1) * limit;

    const query = entityManager.getRepository(User).createQueryBuilder("user");

    // Filter by userType
    query.where("user.userType IN (:...allowedUserTypes)", {
      allowedUserTypes,
    });

    // Filter by country
    if (country) {
      query.andWhere("JSON_EXTRACT(user.country, '$.name') = :country", {
        country,
      });
    }

    // Search by keyword (in email, firstName, or lastName)
    if (keyword) {
      query.andWhere(
        "(user.email LIKE :keyword OR user.firstName LIKE :keyword OR user.lastName LIKE :keyword)",
        { keyword: `%${keyword}%` }
      );
    }

    query.skip(offset).take(limit);

    const [users, total] = await query.getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    return {
      total,
      totalPages,
      currentPage: page,
      users: users.map((user) => ({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        country: user.country ? (user.country as any).name : null,
        userType: user.userType,
        status: user.status,
        verified: user.isVerified,
      })),
    };
  };
}
