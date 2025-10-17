import { EntityManager } from "typeorm";
import { PortfolioProject } from "../../database/entity/PortfolioProject";

export function findPortfolioProjectsByUserIds({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({ userIds }: { userIds: number[] }) => {
    return entityManager.createQueryBuilder(PortfolioProject, 'portfolioProject')
    .where('portfolioProject.user_id IN (:...userIds)', { userIds })
    .leftJoinAndSelect('portfolioProject.user', 'user')
    .getMany();
  }
}