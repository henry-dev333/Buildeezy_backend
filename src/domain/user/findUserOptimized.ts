import { EntityManager } from 'typeorm'
import { User } from '../../database/entity/User'

/**
 * Optimized user profile fetching functions
 * Provides selective loading to improve performance
 */

/**
 * Fast profile loading - only essential data for profile page
 * Loads basic user info + profile design + completion percentage
 */
export function findUserProfileFast({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return (userId: number) => {
    return entityManager
      .createQueryBuilder(User, 'user')
      .leftJoinAndSelect('user.contractorAdditionalInfo', 'contractorAdditionalInfo')
      .leftJoinAndSelect('user.specialistAdditionalInfo', 'specialistAdditionalInfo')
      .leftJoinAndSelect('user.vendorAdditionalInfo', 'vendorAdditionalInfo')
      .leftJoinAndSelect('user.profileDesign', 'profileDesign')
      .leftJoinAndSelect('user.pastClients', 'pastClients')
      .where('user.id = :userId', { userId })
      .getOneOrFail();
  };
}

/**
 * Load only profile design related data (skills, certifications, awards, FAQs)
 * Used when design tab is accessed
 */
export function findUserDesignData({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return (userId: number) => {
    return entityManager
      .createQueryBuilder(User, 'user')
      .leftJoinAndSelect('user.profileDesign', 'profileDesign')
      .leftJoinAndSelect('user.profileFaqs', 'profileFaqs')
      .leftJoinAndSelect('user.profileSkills', 'profileSkills')
      .leftJoinAndSelect('profileSkills.skill', 'skill')
      .leftJoinAndSelect('user.profileAwards', 'profileAwards')
      .leftJoinAndSelect('user.profileCertifications', 'profileCertifications')
      .leftJoinAndSelect('profileCertifications.organization', 'organization')
      .where('user.id = :userId', { userId })
      .getOneOrFail();
  };
}

/**
 * Load only portfolio data
 * Used when portfolio tab is accessed
 */
export function findUserPortfolioData({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return (userId: number) => {
    return entityManager
      .createQueryBuilder(User, 'user')
      .leftJoinAndSelect('user.portfolioProjects', 'portfolioProjects', 'portfolioProjects.status = :publishedStatus', { publishedStatus: 'Published' })
      .where('user.id = :userId', { userId })
      .getOneOrFail();
  };
}

/**
 * Load basic profile info for profile completion calculation
 * Minimal data needed for completion percentage
 */
export function findUserForCompletion({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return (userId: number) => {
    return entityManager
      .createQueryBuilder(User, 'user')
      .leftJoinAndSelect('user.contractorAdditionalInfo', 'contractorAdditionalInfo')
      .leftJoinAndSelect('user.specialistAdditionalInfo', 'specialistAdditionalInfo')
      .leftJoinAndSelect('user.vendorAdditionalInfo', 'vendorAdditionalInfo')
      .leftJoinAndSelect('user.profileDesign', 'profileDesign')
      .leftJoinAndSelect('user.pastClients', 'pastClients')
      .where('user.id = :userId', { userId })
      .getOneOrFail();
  };
}