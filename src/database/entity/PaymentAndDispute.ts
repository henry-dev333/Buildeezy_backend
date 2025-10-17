import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  OneToOne,
} from 'typeorm'
import { Job } from './Job'
import { Milestone } from './Milestone'

export enum PAYMENT_AND_DISPUTE_STATE {
  PARTIAL = 'partial',
  COMPLETED = 'completed',
  DISPUTED = 'disputed',
}

@Entity()
export class PaymentAndDispute {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({
    type: 'enum',
    enum: PAYMENT_AND_DISPUTE_STATE,
    default: PAYMENT_AND_DISPUTE_STATE.COMPLETED,
  })
  state: string

  @Column({ nullable: true })
  hasDeliveredReportsAndCertifications: string | null

  @Column({ nullable: true })
  satisfiedWithMilestone: string | null

  @Column({ nullable: true })
  fullPaymentReleased: string | null

  @Column({ nullable: true })
  amount: string | null

  @Column({ type: 'text', nullable: true })
  sourceOfQuery: string | null

  @Column({ type: 'text', nullable: true })
  resolutionOptions: string | null

  @Column({ nullable: true })
  optionsDiscussed: string | null

  @Column({ type: 'text', nullable: true })
  compromiseAreas: string | null

  @Column({ type: 'text', nullable: true })
  nonCompromisableItems: string | null

  @Column({ nullable: true })
  rectificationProcedureAgreed: string | null

  @Column({ nullable: true })
  anyUnmovableDeadlines: string | null

  @Column({ nullable: true })
  isCompleted: string | null

  @Column({ nullable: true })
  hasWorkedChecked: string | null

  @Column({ type: 'text', nullable: true })
  statement: string | null

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  @Column()
  milestoneId: string

  @Column({ type: 'json', nullable: true })
  documents: string[] | null

  @OneToOne((_type) => Milestone, (milestone) => milestone.paymentAndDispute, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'milestone_id' })
  milestone: Milestone
}
