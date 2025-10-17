import type { EntityManager } from "typeorm";
import { AdvertisementComment } from "../../database/entity/AdvertisementComment";

export function addAdvertisementComment({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    userId,
    advertisementId,
    comment,
  }: {
    userId: number;
    advertisementId: string;
    comment: string;
  }) => {
    // Create new comment
    const newComment = new AdvertisementComment();
    newComment.userId = userId;
    newComment.advertisementId = advertisementId;
    newComment.comment = comment;

    const savedComment = await entityManager.save(
      AdvertisementComment,
      newComment
    );

    // Get updated comment count
    const commentCount = await entityManager.count(AdvertisementComment, {
      where: { advertisementId },
    });

    return {
      id: savedComment.id,
      comment: savedComment.comment,
      commentCount,
      createdAt: savedComment.createdAt,
      message: "Comment added successfully",
    };
  };
}
