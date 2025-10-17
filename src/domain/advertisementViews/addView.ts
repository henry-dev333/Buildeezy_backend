import type { EntityManager } from "typeorm";
import { AdvertisementViews } from "../../database/entity/AdvertisementViews";

export function addAdvertisementView({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async (userId: number, advertisementId: string) => {
    // Check if view already exists (optional - remove if you want to track multiple views)
    const existingView = await entityManager.findOne(AdvertisementViews, {
      where: { userId, advertisementId },
    });

    if (existingView) {
      return {
        viewCount: await getViewCount(entityManager, advertisementId),
        message: "View recorded successfully",
      };
    }

    const view = new AdvertisementViews();
    view.userId = userId;
    view.advertisementId = advertisementId;
    await entityManager.save(AdvertisementViews, view);

    return {
      viewCount: await getViewCount(entityManager, advertisementId),
      message: "View recorded successfully",
    };
  };
}

async function getViewCount(
  entityManager: EntityManager,
  advertisementId: string
) {
  return await entityManager.count(AdvertisementViews, {
    where: { advertisementId },
  });
}
