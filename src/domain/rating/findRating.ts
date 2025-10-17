import { EntityManager } from 'typeorm'
import { Rating } from '../../database/entity/Rating'

export function findRatingForJob({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    userId,
    jobId,
    contractorId,
  }: {
    userId: number;
    jobId: string;
    contractorId: number;
  }) => {
    const RatingRepo = entityManager.getRepository(Rating);
    const rating = await RatingRepo.findOne({
      where: { clientId: userId, jobId, contractorId: contractorId },
    });
    return rating;
  };
}
