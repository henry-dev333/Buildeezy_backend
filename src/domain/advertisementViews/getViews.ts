import type { EntityManager } from "typeorm";
import { AdvertisementViews } from "../../database/entity/AdvertisementViews";

export function getAdvertisementViews({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async (
    advertisementId: string,
    page: number = 1,
    limit: number = 10
  ) => {
    const skip = (page - 1) * limit;

    const [views, totalCount] = await entityManager
      .createQueryBuilder(AdvertisementViews, "view")
      .leftJoinAndSelect("view.user", "user")
      .select([
        "view.id",
        "view.advertisementId",
        "view.createdAt",
        "user.id",
        "user.firstName",
        "user.lastName",
        "user.avatar",
      ])
      .where("view.advertisementId = :advertisementId", { advertisementId })
      .orderBy("view.createdAt", "DESC")
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      views,
      totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
      limit,
    };
  };
}
