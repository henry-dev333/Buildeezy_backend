import { EntityManager } from "typeorm";
import { User } from "../../database/entity/User";
import { Job } from "../../database/entity/Job";
import { JobContractor } from "../../database/entity/JobContractor";

export function addJobContractor({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ job, contractor }: { job: Job; contractor: number }) => {
    const jobContractor = new JobContractor();
    jobContractor.job = job;
    jobContractor.contractorId = contractor;

    return await entityManager.save(JobContractor, jobContractor);
  };
}
