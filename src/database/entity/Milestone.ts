import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToOne,
  Index,
} from "typeorm";
import { Job } from "./Job";
import { PaymentAndDispute } from "./PaymentAndDispute";
import { User } from "./User";

export enum MILESTONE_STATE {
  PENDING = "pending",
  REJECTED = "rejected",
  ACCEPTED = "accepted",
  PENDING_PAYMENT = "pending_payment",
  ACTIVE = "active",
  PARTIAL = "partial",
  COMPLETED = "completed",
  DISPUTED = "disputed",
  PAYMENT_REQUESTED = "payment_requested",
  CANCELLED = "cancelled", // Add this missing state
}

@Entity()
export class Milestone {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({
    type: "enum",
    enum: MILESTONE_STATE,
    default: MILESTONE_STATE.PENDING,
  })
  state: MILESTONE_STATE;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column()
  title: string;

  @Column()
  amount: string;

  @Column({ nullable: true })
  serviceFees: string;

  @Column({ nullable: true })
  platformFees: string;

  @Column({ nullable: true })
  totalAmount: string;

  @Column({ nullable: true })
  currency: string;

  @Column({ type: "date", nullable: true })
  dueDate: Date | null;

  @Column({ type: "json", nullable: true })
  documents: string[] | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column()
  @Index()
  jobId: string;

  @Column()
  @Index() // Add index for better query performance
  contractorId: number;

  @Column({ nullable: true, type: "json" })
  paymentDetailRequest: any;

  @Column({ type: "json", nullable: true })
  paymentDetails: any;

  @Column({ nullable: true })
  paymentId: string;

  @Column({ nullable: true })
  paymentMethodProvider: string;

  @Column({ nullable: true, default: "unpaid" })
  paymentStatus: string;

  @ManyToOne((_type) => Job, (job) => job.milestones, {
    onDelete: "CASCADE",
  })
  @Index()
  @JoinColumn({ name: "job_id" })
  job: Job;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @Index()
  @JoinColumn({ name: "contractor_id" })
  contractor: User;

  @OneToOne(
    () => PaymentAndDispute,
    (paymentAndDispute) => paymentAndDispute.milestone
  )
  paymentAndDispute: PaymentAndDispute;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  localCurrencyAmount?: number;

  @Column({ type: "decimal", precision: 10, scale: 6, nullable: true })
  exchangeRate?: number;

  @Column({ type: "varchar", length: 3, nullable: true })
  paymentCurrency?: string;

  @Column({ type: "datetime", nullable: true })
  autoReleasedAt?: Date;

  @Column({ type: "varchar", length: 255, nullable: true })
  autoReleaseReason?: string;

  @Column({ nullable: true })
  refundId: string;

  @Column({ nullable: true })
  refundStatus: string; // 'pending', 'processed', 'failed', 'requires_manual_processing'

  @Column({ nullable: true })
  refundAmount: string;

  @Column({ type: "datetime", nullable: true })
  refundProcessedAt: Date;

  @Column({ type: "text", nullable: true })
  refundNotes: string;

  // StartButton payout tracking
  @Column({ nullable: true })
  payoutTransferId: string;

  @Column({ nullable: true })
  payoutStatus: string; // 'pending', 'processing', 'successful', 'failed', 'reversed'

  @Column({ type: "datetime", nullable: true })
  payoutCompletedAt: Date;

  @Column({ type: "json", nullable: true })
  originalPaymentDetails: {
    method: string; // 'mobile_money', 'card', 'bank_transfer'
    channel: string; // 'mobile_money', 'card', etc.
    network?: string; // 'MTN', 'Airtel', 'Glo', '9mobile' for mobile money
    last4?: string; // For cards
    bank?: string; // For bank transfers
    paymentCode?: string; // StartButton payment code
  } | null;
}
