import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm'
import { User } from './User'
import { Job } from './Job'

export enum BID_STATE {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

@Entity()
export class Bid {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({
    type: 'enum',
    enum: BID_STATE,
    default: BID_STATE.PENDING,
  })
  state: string

  @Column({ type: 'text', nullable: true })
  description: string | null

  @Column()
  amount: string

  @Column({ type: 'json', nullable: true })
  documents: string[] | null

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  @Column()
  authorId: number

  @ManyToOne((_type) => User, (user) => user.bids, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'author_id' })
  author: User

  @Column()
  jobId: string

  @ManyToOne((_type) => Job, (job) => job.bids, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_id' })
  job: Job

  @Column({ type: 'timestamp', precision: 3, nullable: true })
  rejectedAt: Date | null

  @Column({ type: 'timestamp', precision: 3, nullable: true })
  acceptedAt: Date | null
}
