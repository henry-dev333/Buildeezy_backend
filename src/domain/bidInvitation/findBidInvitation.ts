import { EntityManager } from "typeorm";
import {
  BidInvitation,
  BID_INVITATION_STATUS,
} from "../../database/entity/BidInvitation";

export function findExistingInvitation({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    jobId,
    invitedUserId,
  }: {
    jobId: string;
    invitedUserId: number;
  }) => {
    try {
      return await entityManager.findOne(BidInvitation, {
        where: { jobId, invitedUserId },
        relations: ["job", "invitedUser"],
      });
    } catch (error) {
      throw error;
    }
  };
}

export function findInvitationsByJob({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ jobId }: { jobId: string }) => {
    try {
      return await entityManager.find(BidInvitation, {
        where: { jobId },
        relations: ["invitedUser", "job"],
      });
    } catch (error) {
      throw error;
    }
  };
}

export function findUserInvitations({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ userId }: { userId: number }) => {
    try {
      return await entityManager.find(BidInvitation, {
        where: { invitedUserId: userId },
        relations: ["job", "job.author", "invitedUser"],
      });
    } catch (error) {
      throw error;
    }
  };
}

export function findBidInvitationsByJobId({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ jobId }: { jobId : string }) => {
    try {
      return await entityManager.find(BidInvitation, {
        where: { jobId: jobId },
        relations: ["job", "job.author", "invitedUser"],
      });
    } catch (error) {
      throw error;
    }
  };
}

export function findOneOrFailInvitation({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ invitationId }: { invitationId: string }) => {
    try {
      return await entityManager.findOneOrFail(BidInvitation, {
        where: { id: invitationId },
        relations: ["job", "invitedUser", "job.author"],
      });
    } catch (error) {
      throw error;
    }
  };
}

export function findPendingInvitationsForUser({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ userId }: { userId: number }) => {
    try {
      return await entityManager.find(BidInvitation, {
        where: {
          invitedUserId: userId,
          status: BID_INVITATION_STATUS.PENDING,
        },
        relations: ["job", "job.author"],
      });
    } catch (error) {
      throw error;
    }
  };
}
