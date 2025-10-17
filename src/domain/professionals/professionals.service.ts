import { EntityManager } from 'typeorm';
import { User, USER_TYPE } from '../../database/entity/User';

export function findSpecialistUsers({ entityManager }: { entityManager: EntityManager }) {
  return ({ page = 1, pageSize = 10 }: { page?: number; pageSize?: number }) => {
    return entityManager
      .getRepository(User)
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.profileDesign', 'profileDesign')
      .where('user.userType = :userType', { userType: USER_TYPE.SPECIALIST })
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
  };
}