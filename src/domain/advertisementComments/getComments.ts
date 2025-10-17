import type { EntityManager } from "typeorm";
import { AdvertisementComment } from "../../database/entity/AdvertisementComment";

export function getAdvertisementComments({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async (
    advertisementId: string,
    page: number = 1,
    limit: number = 20
  ) => {
    const skip = (page - 1) * limit;

    const [comments, totalCount] = await entityManager
      .createQueryBuilder(AdvertisementComment, "comment")
      .leftJoinAndSelect("comment.user", "user")
      .select([
        "comment.id",
        "comment.advertisementId",
        "comment.comment",
        "comment.createdAt",
        "user.id",
        "user.firstName",
        "user.lastName",
        "user.avatar",
      ])
      .where("comment.advertisementId = :advertisementId", { advertisementId })
      .orderBy("comment.createdAt", "DESC")
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      comments,
      totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
      limit,
    };
  };
}
