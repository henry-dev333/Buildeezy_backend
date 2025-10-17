import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from "typeorm";

export { Notification, NOTIFICATION_TYPE };

enum NOTIFICATION_TYPE {
  JOB_UPDATED = "job_updated",
  BID_POSTED = "bid_posted",
  BID_ACCEPTED = "bid_accepted",
  BID_REJECTED = "bid_rejected",
  BID_UPDATED = "bid_updated",
  BID_CANCELLED = "bid_cancelled",
  JOB_COMPLETED = "job_completed",
  JOB_DELETED = "job_deleted",
  MILESTONE_CREATED = "milestone_created",
  MILESTONE_UPDATED = "milestone_updated",
  MILESTONE_ACCEPTED = "milestone_accepted",
  MILESTONE_REJECTED = "milestone_rejected",
  MILESTONE_PAID_PARTIALLY = "milestone_paid_partially",
  MILESTONE_PAID_COMPLETELY = "milestone_paid_completely",
  MILESTONE_IN_DISPUTE = "milestone_in_dispute",
  PAYMENT_REQUESTED = "payment_requested",
  BID_INVITATION_SENT = "bid_invitation_sent",
  BID_INVITATION_ACCEPTED = "bid_invitation_accepted",
  BID_INVITATION_REJECTED = "bid_invitation_rejected",
  BID_INVITATION_EXPIRED = "bid_invitation_expired",
  REVIEW_RECEIVED = "review_received",
  MESSAGE_RECEIVED = "message_received",
  AUTO_RELEASE_REMINDER = 'AUTO_RELEASE_REMINDER',
  PAYMENT_AUTO_RELEASED = 'PAYMENT_AUTO_RELEASED',
  MILESTONE_AUTO_RELEASED = 'MILESTONE_AUTO_RELEASED',
}

@Entity()
class Notification {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Index()
  @Column({
    type: "enum",
    enum: NOTIFICATION_TYPE,
  })
  type: NOTIFICATION_TYPE;

  @Index()
  @Column({ type: "int" })
  recipientId: number;

  @Column({ type: "int" })
  actorId: number | null;

  @Column({ type: "uuid", nullable: true })
  jobId: string | null;

  @Column({ type: "uuid", nullable: true })
  bidId: string | null;

  @Column({ type: "uuid", nullable: true })
  milestoneId: string | null;

  @Column({ type: "uuid", nullable: true })
  bidInvitationId: string | null;

  @Column({ type: "int", nullable: true })
  ratingId: number | null;

  @Column({ type: "timestamp", precision: 3, nullable: true })
  readAt: Date | null;

  @Index()
  @CreateDateColumn()
  createdAt: Date;

  @Column()
  messageContent: string;
}
