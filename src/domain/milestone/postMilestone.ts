import { EntityManager } from "typeorm";
import { Milestone, MILESTONE_STATE } from "../../database/entity/Milestone";
export type MilestoneArgs = {
  title?: string;
  description?: string;
  dueDate?: Date;
  amount?: string;
  currency?: string;
  documents?: string[];
  state?: MILESTONE_STATE.PENDING;
};

export function createMilestone({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    payload,
    jobId,
  }: {
    jobId: string;
    payload: MilestoneArgs;
  }) => {
    return await entityManager.save(Milestone, {
      jobId,
      ...payload,
    });
  };
}
