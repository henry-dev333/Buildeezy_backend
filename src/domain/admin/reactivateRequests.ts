import { EntityManager } from "typeorm";
import { ReactivateRequest } from "../../database/entity/ReactivateRequest";

export async function getFormattedReactivateRequests(
  entityManager: EntityManager,
  page: number,
  pageSize: number
) {
  const [requests, total] = await entityManager
    .getRepository(ReactivateRequest)
    .createQueryBuilder("reactivateRequest")
    .leftJoinAndSelect("reactivateRequest.user", "user")
    .orderBy("reactivateRequest.id", "DESC")
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  const totalPages = Math.ceil(total / pageSize);

  return {
    data: requests.map((request) => ({
      userId:request.userId,
      name: request.user.firstName,
      reason: request.reason,
      userType: request.user.userType,
      requestDate: "30-05-2025", 

    })),
    meta: {
      page,
      totalPages,
      totalRecords: total,
    },
  };
}
