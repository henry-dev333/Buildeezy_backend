import { EntityManager, In } from 'typeorm'
import { STATUS, User } from '../../database/entity/User'

type FindArgs = {
  email: string
  otp?: string
  id?: number
}

export function findUserByDetails({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ email, ...payload }: FindArgs) => {
    return await entityManager.findOne(User, {
      where: { email, ...payload },
      relations: {
        clientAdditionalInfo: true,
        vendorAdditionalInfo: true,
        specialistAdditionalInfo: true,
        contractorAdditionalInfo: true,
      },
    })
  }
}

export function findUserByDetailsOrFail({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (userId: number) => {
    const user = await entityManager.findOneOrFail(User, {
      where: { id: userId },
    })

    return user
  }
}

export function findUserByEmailsOrFail({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (email: string) => {
    const user = await entityManager.findOneOrFail(User, {
      where: { email },
    })

    return user
  }
}

export function selectUser({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return entityManager
    .createQueryBuilder(User, 'user')
    .leftJoinAndSelect('user.clientAdditionalInfo', 'clientAdditionalInfo')
    .leftJoinAndSelect('user.pastClients', 'pastClients')
    .leftJoinAndSelect(
      'user.contractorAdditionalInfo',
      'contractorAdditionalInfo'
    )
    .leftJoinAndSelect(
      'user.specialistAdditionalInfo',
      'specialistAdditionalInfo'
    )
    .leftJoinAndSelect('user.vendorAdditionalInfo', 'vendorAdditionalInfo')
    .leftJoinAndSelect('user.profileDesign', 'profileDesign')
}

export function findUser({ entityManager }: { entityManager: EntityManager }) {
  return async (userId: number) => {
    const user = selectUser({ entityManager }).where('user.id = :userId', {
      userId,
    })

    return await user.getOneOrFail()
  }
}

export function findUserOrFail({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (userId: number) => {
    const UserRepo = entityManager.getRepository(User)

    const user = await UserRepo.findOneOrFail({
      where: { id: userId },
      relations: {
        clientAdditionalInfo: true,
        vendorAdditionalInfo: true,
        contractorAdditionalInfo: true,
        specialistAdditionalInfo: true,
        pastClients: true,
      },
    })

    return user
  }
}

export function findUserProfileOrFail({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return (userId: number) => {
    return entityManager
      .createQueryBuilder(User, 'user')
      .leftJoinAndSelect('user.clientAdditionalInfo', 'clientAdditionalInfo')
      .leftJoinAndSelect('user.contractorAdditionalInfo', 'contractorAdditionalInfo')
      .leftJoinAndSelect(
        'contractorAdditionalInfo.professionalAffiliations',
        'contractorProfessionalAffiliations'
      )
      .leftJoinAndSelect('user.specialistAdditionalInfo', 'specialistAdditionalInfo')
      .leftJoinAndSelect(
        'specialistAdditionalInfo.professionalAffiliations',
        'specialistProfessionalAffiliations'
      )
      .leftJoinAndSelect('user.vendorAdditionalInfo', 'vendorAdditionalInfo')
      .leftJoinAndSelect('user.pastClients', 'pastClients')
      .leftJoinAndSelect('pastClients.job', 'job')
      .leftJoinAndSelect('job.author', 'author')
      .leftJoinAndSelect('job.rating', 'rating')
      .leftJoinAndSelect('user.profileFaqs', 'profileFaqs')
      .leftJoinAndSelect('user.profileSkills', 'profileSkills')
      .leftJoinAndSelect('profileSkills.skill', 'skill')
      .leftJoinAndSelect('user.profileAwards', 'profileAwards')
      .leftJoinAndSelect('user.profileCertifications', 'profileCertifications')
      .leftJoinAndSelect('profileCertifications.organization', 'organization')
      .leftJoinAndSelect('user.profileDesign', 'profileDesign')
      .leftJoinAndSelect('user.portfolioProjects', 'portfolioProjects', 'portfolioProjects.status = :publishedStatus', { publishedStatus: 'Published' })
      .where('user.id = :userId', { userId })
      .getOneOrFail();
  };
}


export function findUserWithDetails({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (query: string) => {
    return await entityManager
      .createQueryBuilder(User, 'user')
      .leftJoinAndSelect('user.clientAdditionalInfo', 'clientAdditionalInfo')
      .leftJoinAndSelect(
        'user.contractorAdditionalInfo',
        'contractorAdditionalInfo'
      )
      .leftJoinAndSelect(
        'user.specialistAdditionalInfo',
        'specialistAdditionalInfo'
      )
      .leftJoinAndSelect('user.vendorAdditionalInfo', 'vendorAdditionalInfo')
      .leftJoinAndSelect('user.pastClients', 'pastClients')
      .where(
        'user.phoneNumber = :query OR user.email = :query OR user.firstName = :query OR user.lastName = :query',
        { query }
      )
      .getMany()
  }
}

export function findUsersForChat({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({ page, pageSize }: { page: number; pageSize: number }) => {
    const userQuery = selectUser({ entityManager }).where(
      'user.status IN (:...statuses)',
      { statuses: [STATUS.UNVERIFIED, STATUS.VERIFIED, STATUS.REGISTERED, STATUS.DEACTIVETED] }
    )

    return userQuery.orderBy({ 'user.createdAt': 'DESC' })
  }
}

export function findUsersByAudienceTypes({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({ userTypes }: { userTypes: string[] | 'all' }) => {
    const userQuery = selectUser({ entityManager });
    
    if (userTypes === 'all') {
      return userQuery.where('user.user_type IS NOT NULL').orderBy({ 'user.createdAt': 'DESC' });
    } else {
      return userQuery.where('user.user_type IN (:...userTypes)', { userTypes }).orderBy({ 'user.createdAt': 'DESC' });
    }
  }
}

export function findUserByPhoneNumbers({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (phoneNumbers: string[]) => {
    return await entityManager.getRepository(User).find({
      where: { phoneNumber: In(phoneNumbers) }
    })
  }
}
