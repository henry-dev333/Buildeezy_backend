import type { EntityManager } from "typeorm";
import { AdvertisementComment } from "../../database/entity/AdvertisementComment";

export function deleteAdvertisementComment({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    userId,
    commentId,
  }: {
    userId: number;
    commentId: string;
  }) => {
    // Find the comment
    const comment = await entityManager.findOne(AdvertisementComment, {
      where: { id: commentId, userId },
      relations: ["advertisement"],
    });

    if (!comment) {
      throw new Error("Comment not found or not owned by user");
    }

    // Delete the comment
    await entityManager.remove(AdvertisementComment, comment);

    // Get updated comment count
    const commentCount = await entityManager.count(AdvertisementComment, {
      where: { advertisementId: comment.advertisement.id },
    });

    return {
      success: true,
      commentCount,
      message: "Comment deleted successfully",
    };
  };
}
