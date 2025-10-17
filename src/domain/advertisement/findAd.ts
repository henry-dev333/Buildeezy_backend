import { EntityManager } from "typeorm";
import { AD_STATE, Advertisement } from "../../database/entity/Advertisement";
import { AdvertisementLike } from "../../database/entity/AdvertisementLike";
import { AdvertisementViews } from "../../database/entity/AdvertisementViews";
import { AdvertisementComment } from "../../database/entity/AdvertisementComment";
import { AdvertisementImpression } from "../../database/entity/AdvertisementImpression";

export function findUserCreatedAd({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ userId, adId }: { userId: number; adId: string }) => {
    const AdRepo = entityManager.getRepository(Advertisement);
    const job = await AdRepo.findOne({
      where: { id: adId, authorId: userId },
      relations: {
        author: true,
      },
    });
    return job;
  };
}

export function findCreatedAd({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ adId }: { adId: string }) => {
    return await entityManager
      .createQueryBuilder(Advertisement, "ad")
      .leftJoinAndSelect("ad.author", "author")
      .leftJoinAndSelect("author.clientAdditionalInfo", "clientAdditionalInfo")
      .leftJoinAndSelect("author.pastClients", "pastClients")
      .leftJoinAndSelect(
        "author.contractorAdditionalInfo",
        "contractorAdditionalInfo"
      )
      .leftJoinAndSelect(
        "author.specialistAdditionalInfo",
        "specialistAdditionalInfo"
      )
      .leftJoinAndSelect("author.vendorAdditionalInfo", "vendorAdditionalInfo")

      .leftJoin(
        (qb) =>
          qb
            .select("like.advertisementId", "like_advertisementId")
            .addSelect("COUNT(*)", "likeCount")
            .from(AdvertisementLike, "like")
            .groupBy("like.advertisementId"),
        "likes",
        "likes.like_advertisementId = ad.id"
      )
      .leftJoin(
        (qb) =>
          qb
            .select("view.advertisementId", "view_advertisementId")
            .addSelect("COUNT(*)", "viewCount")
            .from(AdvertisementViews, "view")
            .groupBy("view.advertisementId"),
        "views",
        "views.view_advertisementId = ad.id"
      )
      .leftJoin(
        (qb) =>
          qb
            .select("comment.advertisementId", "comment_advertisementId")
            .addSelect("COUNT(*)", "commentCount")
            .from(AdvertisementComment, "comment")
            .groupBy("comment.advertisementId"),
        "comments",
        "comments.comment_advertisementId = ad.id"
      )

      .addSelect("COALESCE(likes.likeCount, 0)", "likeCount")
      .addSelect("COALESCE(views.viewCount, 0)", "viewCount")
      .addSelect("COALESCE(comments.commentCount, 0)", "commentCount")

      .where("ad.id = :adId", { adId })
      .getRawAndEntities()
      .then(({ entities: [ad], raw }) => {
        if (!ad) return null;
        // @ts-ignore safely attach counts
        ad.likeCount = Number(raw[0]?.likeCount || 0);
        // @ts-ignore
        ad.viewCount = Number(raw[0]?.viewCount || 0);
        // @ts-ignore
        ad.commentCount = Number(raw[0]?.commentCount || 0);
        return ad;
      });
  };
}

export function findOneOrFailCreatedAd({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ userId, adId }: { userId: number; adId: string }) => {
    const AdRepo = entityManager.getRepository(Advertisement);
    const ad = await AdRepo.findOneOrFail({
      where: { id: adId, authorId: userId },
      relations: { author: true },
    });
    return ad;
  };
}

export function selectMyAds({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return ({
    page,
    pageSize,
    authorId,
    state,
    adType,
  }: {
    page: number;
    pageSize: number;
    authorId: number;
    state: string[];
    adType?: string;
  }) => {
    const query = entityManager
      .createQueryBuilder(Advertisement, "ad")
      .leftJoinAndSelect("ad.author", "author")
      // Join with likes subquery to get like count
      .leftJoin(
        (qb) =>
          qb
            .select("like.advertisementId", "like_advertisementId")
            .addSelect("COUNT(*)", "likeCount")
            .from("advertisement_likes", "like")
            .groupBy("like.advertisementId"),
        "likes",
        "likes.like_advertisementId = ad.id"
      )
      // Join with views subquery to get view count
      .leftJoin(
        (qb) =>
          qb
            .select("view.advertisementId", "view_advertisementId")
            .addSelect("COUNT(*)", "viewCount")
            .from("advertisement_views", "view")
            .groupBy("view.advertisementId"),
        "views",
        "views.view_advertisementId = ad.id"
      )
      // Join with comments subquery to get comment count
      .leftJoin(
        (qb) =>
          qb
            .select("comment.advertisementId", "comment_advertisementId")
            .addSelect("COUNT(*)", "commentCount")
            .from("advertisement_comments", "comment")
            .groupBy("comment.advertisementId"),
        "comments",
        "comments.comment_advertisementId = ad.id"
      )
      // Join with impressions subquery to get impression count
      .leftJoin(
        (qb) =>
          qb
            .select("impression.advertisementId", "impression_advertisementId")
            .addSelect("COUNT(*)", "impressionCount")
            .from("advertisement_impressions", "impression")
            .groupBy("impression.advertisementId"),
        "impressions",
        "impressions.impression_advertisementId = ad.id"
      )
      // Add select statements for the counts
      .addSelect("COALESCE(likes.likeCount, 0)", "likeCount")
      .addSelect("COALESCE(views.viewCount, 0)", "viewCount")
      .addSelect("COALESCE(comments.commentCount, 0)", "commentCount")
      .addSelect("COALESCE(impressions.impressionCount, 0)", "impressionCount")
      .where("ad.authorId = :authorId", {
        authorId,
      })
      .andWhere("ad.state IN (:...state)", {
        state,
      });

    if (adType) {
      query.andWhere("ad.adType = :adType", { adType });
    }

    return query
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .orderBy({ "ad.createdAt": "DESC" });
  };
}

export function selectAds({ entityManager }: { entityManager: EntityManager }) {
  return ({
    page,
    pageSize,
    userId,
    userType,
    adType,
  }: {
    page: number;
    pageSize: number;
    userId: number;
    userType: string;
    adType?: string;
  }) => {
    const currentDate = new Date();

    const query = entityManager
      .createQueryBuilder(Advertisement, "ad")
      .leftJoinAndSelect("ad.author", "author")
      .leftJoin(
        (qb) =>
          qb
            .select("like.advertisementId", "like_advertisementId")
            .addSelect("COUNT(*)", "likeCount")
            .from(AdvertisementLike, "like")
            .groupBy("like.advertisementId"),
        "likes",
        "likes.like_advertisementId = ad.id"
      )
      .leftJoin(
        (qb) =>
          qb
            .select("view.advertisementId", "view_advertisementId")
            .addSelect("COUNT(*)", "viewCount")
            .from(AdvertisementViews, "view")
            .groupBy("view.advertisementId"),
        "views",
        "views.view_advertisementId = ad.id"
      )
      .leftJoin(
        (qb) =>
          qb
            .select("comment.advertisementId", "comment_advertisementId")
            .addSelect("COUNT(*)", "commentCount")
            .from(AdvertisementComment, "comment")
            .groupBy("comment.advertisementId"),
        "comments",
        "comments.comment_advertisementId = ad.id"
      )
      .leftJoin(
        (qb) =>
          qb
            .select("impression.advertisementId", "impression_advertisementId")
            .addSelect("COUNT(*)", "impressionCount")
            .from(AdvertisementImpression, "impression")
            .groupBy("impression.advertisementId"),
        "impressions",
        "impressions.impression_advertisementId = ad.id"
      )
      .leftJoin(
        AdvertisementLike,
        "user_like",
        "user_like.advertisementId = ad.id AND user_like.userId = :userId",
        { userId }
      )
      .addSelect("COALESCE(likes.likeCount, 0)", "likeCount")
      .addSelect("COALESCE(views.viewCount, 0)", "viewCount")
      .addSelect("COALESCE(comments.commentCount, 0)", "commentCount")
      .addSelect("COALESCE(impressions.impressionCount, 0)", "impressionCount")
      .addSelect("CASE WHEN user_like.id IS NOT NULL THEN 1 ELSE 0 END", "isLiked")
      .andWhere("ad.state = :state", { state: "active" })
      .andWhere("JSON_CONTAINS(ad.audience, :userType)", {
        userType: JSON.stringify([userType]),
      })
      .andWhere(
        "(ad.startAt <= :currentDate) AND (ad.expireAt >= :currentDate)",
        { currentDate }
      );

    if (adType) {
      query.andWhere("ad.adType = :adType", { adType });
    }

    return query
      .orderBy("ad.createdAt", "DESC")
      .skip((page - 1) * pageSize)
      .take(pageSize);
  };
}
