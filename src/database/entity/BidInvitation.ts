import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  Index,
  BeforeInsert,
  BeforeUpdate,
} from "typeorm";
import { Job } from "./Job"; // Import the Job entity
import { User } from "./User"; // Import the User entity

export enum BID_INVITATION_STATUS {
  PENDING = "pending",
  ACCEPTED = "accepted",
  REJECTED = "rejected",
}

@Entity("bid_invitations")
export class BidInvitation {
  @PrimaryGeneratedColumn("uuid") // Use UUID as the primary key
  id: string;

  @ManyToOne(() => Job, { onDelete: "CASCADE" }) // Unidirectional relationship with Job
  job: Job;

  @Column({ type: "uuid" }) // Foreign key to jobs(id)
  @Index() // Add index for better query performance
  jobId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" }) // Unidirectional relationship with User
  @Index() // Add index for better query performance
  invitedUser: User;

  @Column() // Foreign key to user(id)
  @Index() // Add index for better query performance
  invitedUserId: number;

  @Column({
    type: "enum",
    enum: BID_INVITATION_STATUS,
    default: BID_INVITATION_STATUS.PENDING,
  })
  @Index() // Add index for better query performance
  status: BID_INVITATION_STATUS; // Status of the invitation

  @Column()
  title: string

  @Column()
  comments: string

  @Column()
  budget: string

  @Column({ type: "timestamp" })
  startDate: Date;

  @CreateDateColumn()
  createdAt: Date; // Timestamp for creation

  @UpdateDateColumn()
  updatedAt: Date; // Timestamp for updates

  @Column({ type: "timestamp" })
  @Index() // Add index for better query performance
  expiresAt: Date;

  // Automatically set expiration when creating new pending invitations
  @BeforeInsert()
  setDefaultExpiration() {
    if (this.status === BID_INVITATION_STATUS.PENDING && !this.expiresAt) {
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() + 7); // 7 days from now
      this.expiresAt = expirationDate;
    }
  }

  // Automatically update status if invitation has expired
  @BeforeUpdate()
  @BeforeInsert()
  checkExpiration() {
    if (
      this.status === BID_INVITATION_STATUS.PENDING &&
      this.expiresAt &&
      new Date() > this.expiresAt
    ) {
      this.status = BID_INVITATION_STATUS.REJECTED;
      this.updatedAt = new Date();
    }
  }
}
