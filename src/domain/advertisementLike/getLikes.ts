import type { EntityManager } from "typeorm";
import { AdvertisementLike } from "../../database/entity/AdvertisementLike";

export function getAdvertisementLikes({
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

    const [likes, totalCount] = await entityManager
      .createQueryBuilder(AdvertisementLike, "like")
      .leftJoinAndSelect("like.user", "user")
      .select([
        "like.id",
        "like.advertisementId",
        "like.createdAt",
        "user.id",
        "user.firstName",
        "user.lastName",
        "user.avatar",
      ])
      .where("like.advertisementId = :advertisementId", { advertisementId })
      .orderBy("like.createdAt", "DESC")
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      likes,
      totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
      limit,
    };
  };
}
