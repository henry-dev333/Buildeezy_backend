import { EntityManager } from "typeorm";
import {
  BidInvitation,
  BID_INVITATION_STATUS,
} from "../../database/entity/BidInvitation";
import { findOneOrFailInvitation } from "./findBidInvitation";

export function acceptInvitation({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ invitationId }: { invitationId: string }) => {
    try {
      await entityManager.update(
        BidInvitation,
        { id: invitationId },
        {
          status: BID_INVITATION_STATUS.ACCEPTED,
        }
      );
      return await findOneOrFailInvitation({ entityManager })({ invitationId });
    } catch (error) {
      throw error;
    }
  };
}

export function rejectInvitation({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ invitationId }: { invitationId: string }) => {
    try {
      await entityManager.update(
        BidInvitation,
        { id: invitationId },
        {
          status: BID_INVITATION_STATUS.REJECTED,
        }
      );
      return await findOneOrFailInvitation({ entityManager })({ invitationId });
    } catch (error) {
      throw error;
    }
  };
}

// export function cancelInvitation({ entityManager }: { entityManager: EntityManager }) {
//   return async ({ invitationId, createdBy }: { invitationId: string; createdBy: string }) => {
//     await entityManager.delete(BidInvitation, {
//       id: invitationId,
//       invitedUserId: createdBy, // Not mention commented for now
//       status: BID_INVITATION_STATUS.PENDING,
//     })
//   }
// }
