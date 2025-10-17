import { EntityManager, LessThan } from "typeorm";
import {
  BID_INVITATION_STATUS,
  BidInvitation,
} from "../../../database/entity/BidInvitation";
import {
  FirebaseMessaging,
  sendNotification,
} from "../../../domain/Notification/sendNotification";
import { NOTIFICATION_TYPE } from "../../../database/entity/Notifications";

export async function processExpiredInvitations({
  entityManager,
  firebaseMessaging,
}: {
  entityManager: EntityManager;
  firebaseMessaging: FirebaseMessaging;
}) {
  const now = new Date();

  // Find all pending invitations that have expired
  const expiredInvitations = await entityManager.find(BidInvitation, {
    where: {
      status: BID_INVITATION_STATUS.PENDING,
      expiresAt: LessThan(now),
    },
    relations: ["job", "invitedUser"],
  });

  for (const invitation of expiredInvitations) {
    // Update status to rejected
    invitation.status = BID_INVITATION_STATUS.REJECTED;
    invitation.updatedAt = new Date();
    await entityManager.save(invitation);

    // Send notification to job owner
    await sendNotification({ entityManager, firebaseMessaging })({
      type: NOTIFICATION_TYPE.BID_INVITATION_EXPIRED,
      actorId: invitation.invitedUserId,
      recipientId: invitation.job.authorId,
      jobId: invitation.jobId,
      bidInvitationId: invitation.id,
    });
  }
}
