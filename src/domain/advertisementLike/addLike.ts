import type { EntityManager } from "typeorm";
import { AdvertisementLike } from "../../database/entity/AdvertisementLike";

export function toggleLike({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async (userId: number, advertisementId: string) => {
    const existingLike = await entityManager.findOne(AdvertisementLike, {
      where: { userId: userId, advertisementId },
    });

    let message: string;
    let liked: boolean;

    if (existingLike) {
      await entityManager.remove(AdvertisementLike, existingLike);
      message = "Like removed successfully";
      liked = false;
    } else {
      const like = new AdvertisementLike();
      like.userId = userId as any;
      like.advertisementId = advertisementId;
      await entityManager.save(AdvertisementLike, like);
      message = "Like added successfully";
      liked = true;
    }

    // Get updated like count
    const likeCount = await entityManager.count(AdvertisementLike, {
      where: { advertisementId },
    });

    return { liked, likeCount, message };
  };
}
