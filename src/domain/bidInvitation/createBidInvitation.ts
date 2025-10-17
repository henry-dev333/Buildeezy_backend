import { EntityManager } from "typeorm";
import {
  BidInvitation,
  BID_INVITATION_STATUS,
} from "../../database/entity/BidInvitation";
import { Job } from "../../database/entity/Job";
import { User } from "../../database/entity/User";

export function createBidInvitation({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    jobId,
    invitedUserId,
    payload,
  }: {
    jobId: string;
    invitedUserId: number;
    payload: {
      title: string;
      comments: string;
      budget: string;
      startDate: string;
    };
  }) => {
    try {
      const invitation = new BidInvitation();
      invitation.jobId = jobId;
      invitation.invitedUserId = invitedUserId;

      // Set relations using entity instances
      invitation.job = await entityManager.findOneOrFail(Job, {
        where: { id: jobId },
      });
      invitation.invitedUser = await entityManager.findOneOrFail(User, {
        where: { id: invitedUserId },
      });
      invitation.comments = payload.comments;
      invitation.title = payload.title;
      invitation.budget = payload.budget;
      invitation.startDate = new Date(payload.startDate);

      invitation.status = BID_INVITATION_STATUS.PENDING;

      return await entityManager.save(BidInvitation, invitation);
    } catch (error) {
      throw error;
    }
  };
}
