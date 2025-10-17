import { Brackets, EntityManager, In, SelectQueryBuilder } from 'typeorm'
import { Job, STATE } from '../../database/entity/Job'
import { BID_INVITATION_STATUS } from '../../database/entity/BidInvitation';
import { User } from '../../database/entity/User';
import { UserSettings } from '../../database/entity/UserSettings';

export function findUserCreatedJob({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ userId, jobId }: { userId: number; jobId: string }) => {
    const JobRepo = entityManager.getRepository(Job)
    const job = await JobRepo.findOne({
      where: { id: jobId, authorId: userId },
      relations: {
        author: true,
        bids: true,
      },
    })
    return job
  }
}

export function findUserJobCreatedWithState({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    userId,
    jobId,
    state,
  }: {
    userId: number
    jobId: string
    state?: string[]
  }) => {
    const JobRepo = entityManager.getRepository(Job)
    const job = await JobRepo.findOne({
      where: { id: jobId, authorId: userId, state: In(state) },
    })
    return job
  }
}

export function findCreatedJob({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ jobId }: { jobId: string }) => {
    const JobRepo = entityManager.getRepository(Job)
    const job = await JobRepo.findOne({
      where: { id: jobId },
      relations: {
        author: true,
      },
    })
    return job
  }
}

export function findOneOrFailCreatedJob({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ userId, jobId }: { userId: number; jobId: string }) => {
    const JobRepo = entityManager.getRepository(Job)
    const job = await JobRepo.findOneOrFail({
      where: { id: jobId, authorId: userId },
      relations: { author: true },
    })
    return job
  }
}

export function selectSingleJob({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({ jobId }: { jobId: string }) => {
    return entityManager
      .createQueryBuilder(Job, 'job')
      .leftJoinAndSelect('job.author', 'author')
      .leftJoinAndSelect('job.contractor', 'contractor') // remove later
      .leftJoin('job.jobContractors', 'jobContractors')
      .leftJoin('jobContractors.contractor', 'contractors')
      .leftJoinAndSelect('job.bids', 'bids')
      .leftJoinAndSelect('bids.author', 'bidAuthor')
      .leftJoinAndSelect('job.milestones', 'milestones')
      .leftJoin('job.document', 'fileDocuments')
      .addSelect('fileDocuments')
      .addSelect([
        'jobContractors.id',
        'contractors.id',
        'contractors.firstName',
        'contractors.lastName',
        'contractors.avatar',
        'contractors.email',
      ])
      .where('job.id = :jobId', {
        jobId,
      })
      .addOrderBy('milestones.createdAt', 'ASC')
  }
}

export function selectMyJobs({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({
    page,
    pageSize,
    authorId,
    state,
    query,
  }: {
    page: number
    pageSize: number
    authorId: number
    state: string[]
    query?: string
  }) => {
    let myJobQuery = entityManager
      .createQueryBuilder(Job, 'job')
      .leftJoinAndSelect('job.author', 'author')
      .leftJoinAndSelect('job.contractor', 'contractor') // remove later
      .leftJoin('job.jobContractors', 'jobContractors')
      .leftJoin('jobContractors.contractor', 'contractors')
      .leftJoinAndSelect('job.bids', 'bids')
      .leftJoinAndSelect('bids.author', 'bidAuthor')
      .leftJoinAndSelect('job.milestones', 'milestones')
      .addSelect([
        'jobContractors.id',
        'contractors.id',
        'contractors.firstName',
        'contractors.lastName',
        'contractors.avatar',
        'contractors.email',
      ])
      .where('job.authorId = :authorId', {
        authorId,
      })
      .andWhere('job.state IN (:...state)', {
        state,
      })

    if (state.includes(STATE.ACTIVE)) {
      myJobQuery.orderBy({ 'job.pinnedAt': 'DESC', 'job.createdAt': 'DESC' })
    } else {
      myJobQuery.orderBy({ 'job.createdAt': 'DESC' })
    }

    if (query) {
      addSearch({ selectQuery: myJobQuery, query })
    }
    return myJobQuery
      .addOrderBy('milestones.createdAt', 'ASC')
      .addOrderBy('job.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
  }
}

export function selectMyActiveJobs({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({
    page,
    pageSize,
    contractorId,
    state,
    query,
  }: {
    page: number
    pageSize: number
    contractorId: number
    state: string[]
    query?: string
  }) => {
    let selectQuery = entityManager
      .createQueryBuilder(Job, 'job')
      .leftJoinAndSelect('job.author', 'author')
      .leftJoinAndSelect('job.contractor', 'contractor') // remove later
      .leftJoin('job.jobContractors', 'jobContractors')
      .leftJoin('jobContractors.contractor', 'contractors')
      .leftJoinAndSelect('job.milestones', 'milestones')
      .leftJoinAndSelect('job.bidInvitations', 'bidInvitations', 'bidInvitations.status = :acceptedStatus AND job.authorId = :contractorId', { acceptedStatus: BID_INVITATION_STATUS.ACCEPTED, contractorId })
      .addSelect([
        'jobContractors.id',
        'contractors.id',
        'contractors.firstName',
        'contractors.lastName',
        'contractors.avatar',
        'contractors.email',
      ])
      .where(
        new Brackets((qb) => {
          qb.where('job.authorId = :contractorId', { contractorId }).
          orWhere('jobContractors.contractor_id = :contractorId', { contractorId })
        })
      )
      .andWhere('job.state IN (:...state)', { 
        state,
       })

    if (query) {
      addSearch({ selectQuery, query })
    }

    return selectQuery
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .orderBy({ 'job.updatedAt': 'DESC' })
      .addOrderBy('job.id', 'DESC')
      .addOrderBy('milestones.createdAt', 'ASC')
  }
}

export function findCreatedJobWithState({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return ({ jobId, state = ['active'] }: { state?: string[]; jobId: string }) => {
    return entityManager
      .createQueryBuilder(Job, 'job')
      .leftJoinAndSelect('job.author', 'author')
      .leftJoinAndSelect('job.bids', 'bids')
      .where('job.id = :jobId', {
        jobId,
      })
      .andWhere('job.state IN (:...state)', {
        state
      })
  }
}

export async function selectAllJobs({
  entityManager,
  userId,
  country
}: {
  entityManager: EntityManager;
  userId: number;
  country: string
}) {
  const user = await entityManager.getRepository(User).findOne({
    where: { id: userId },
    select: ['country'],
  }); 

  const userSettings = await entityManager.getRepository(UserSettings).findOne({
    where: { userId: userId },
    select: ["isGlobalLocation"]
  });

  const userCountry = user?.country as { name?: string };
  const isGlobalLocation = userSettings?.isGlobalLocation ?? false;
  return ({
    page,
    pageSize,
    userId,
    query,
    jobTypePreference,
  }: {
    page: number
    pageSize: number
    userId: number
    query?: string
    jobTypePreference: string
  }) => {  
    const searchQuery = entityManager
      .createQueryBuilder(Job, 'job')
      .leftJoinAndSelect('job.author', 'author')
      .leftJoinAndSelect('job.bids', 'bids')
      // .where('job.authorId != :userId', { userId })
      .andWhere('job.state = :state', { state: STATE.ACTIVE })

    if (!isGlobalLocation) {
      const countryName = country || userCountry?.name;
      if (countryName) {
        searchQuery.andWhere(
          `JSON_UNQUOTE(JSON_EXTRACT(job.country, '$.name')) = :country`,
          { country: countryName }
        );
      }
    }

    if (query) {
      addSearch({ selectQuery: searchQuery, query })
    }

    return jobTypePreference
      ? searchQuery
          .addSelect(
            `CASE WHEN job.jobsToBeDone = :jobTypePreference THEN 1 ELSE 0 END`,
            'jobPreferenceOrder'
          )
          .skip((page - 1) * pageSize)
          .take(pageSize)
          .orderBy('jobPreferenceOrder', 'DESC') // Priority: 1 (preferred) comes first
          .addOrderBy('job.createdAt', 'DESC')
          .setParameters({ jobTypePreference })
      : searchQuery
          .skip((page - 1) * pageSize)
          .take(pageSize)
          .addOrderBy('job.createdAt', 'DESC')
  }
}

function addSearch({
  selectQuery,
  query,
}: {
  selectQuery: SelectQueryBuilder<Job>
  query: string
}) {
  const keywords = query.trim().split(/\s+/)

  selectQuery.andWhere(
    new Brackets((qb) => {
      keywords.forEach((keyword, index) => {
        qb.orWhere(
          `LOWER(job.title) LIKE LOWER(:query${index}) OR
           LOWER(job.startTimePreference) LIKE LOWER(:query${index}) OR
           LOWER(job.address) LIKE LOWER(:query${index}) OR
           LOWER(author.firstName) LIKE LOWER(:query${index}) OR
           LOWER(author.lastName) LIKE LOWER(:query${index}) OR
           LOWER(JSON_UNQUOTE(JSON_EXTRACT(job.city, '$.name'))) LIKE LOWER(:query${index}) OR
           LOWER(JSON_UNQUOTE(JSON_EXTRACT(job.country, '$.name'))) LIKE LOWER(:query${index})`,
          {
            [`query${index}`]: `%${keyword}%`,
          }
        )
      })
    })
  )

  return selectQuery
}
