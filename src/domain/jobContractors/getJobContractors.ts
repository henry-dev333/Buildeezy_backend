import { EntityManager } from "typeorm";
import { JobContractor } from "../../database/entity/JobContractor";

export function findJobContractorsByJobId({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ jobId }: { jobId: string }) => {
    const jobContractorRepo = entityManager.getRepository(JobContractor);

    return jobContractorRepo.find({
      where: { job: { id: jobId } },
      relations: {
        contractor: true,
      },
    });
  };
}
