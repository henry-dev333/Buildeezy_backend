import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Milestone } from "./Milestone";
import { User } from "./User";

export enum MilestoneTransactionStatus {
  PENDING = "pending",
  PAID = "paid",
  FAILED = "failed",
}

export enum MilestonePaymentType {
  FULL = "full",
  PARTIAL = "partial",
}

@Entity("milestone_transactions")
export class MilestoneTransaction {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Milestone, { onDelete: "CASCADE" })
  @JoinColumn({ name: "milestone_id" })
  milestone: Milestone;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "recipient_id" })
  recipient: User;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  amount: number;

  @Column({
    type: "enum",
    enum: MilestoneTransactionStatus,
    default: MilestoneTransactionStatus.PENDING,
  })
  status: MilestoneTransactionStatus;

  @Column({ type: "enum", enum: MilestonePaymentType, nullable: true })
  paymentType: MilestonePaymentType;

  @Column({ nullable: true })
  stripePaymentId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: "boolean", default: false })
  isAutoReleased?: boolean;

  @Column({ type: "datetime", nullable: true })
  autoReleaseDate?: Date;
}
