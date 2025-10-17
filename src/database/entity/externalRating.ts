import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { User } from './User'
import { RATING_NUMBER } from './Rating'

export enum FEEDBACK {
  POOR = 'poor',
  FAIR = 'fair',
  GOOD = 'good',
  EXCELLENT = 'excellent',
}

@Entity()
export class ExternalRating {
  @PrimaryGeneratedColumn()
  id: number

  @Column()
  name: string

  @Column()
  email: string

  @Column()
  phoneNumber: string

  @Column({ type: 'json', nullable: true })
  country: object | null

  @Column({ type: 'json', nullable: true })
  city: object | null

  @Column({ type: 'date', nullable: true })
  startDate: Date | null

  @Column({ type: 'date', nullable: true })
  endDate: Date | null

  @Column()
  cost: string

  @Column({ type: 'json', nullable: true })
  services: string[] | null

  @Column({ type: 'text', nullable: true })
  likes: string

  @Column({ type: 'text', nullable: true })
  dislikes: string

  @Column()
  authorId: number

  @ManyToOne((_type) => User, (user) => user.externalRatings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'author_id' })
  author: User

  @CreateDateColumn()
  createdAt: Date

  @Column({
    type: 'enum',
    enum: RATING_NUMBER,
    default: RATING_NUMBER.ONE,
  })
  quality: number

  @Column({ type: 'text', nullable: true })
  qualityReason: string | null

  @Column({
    type: 'enum',
    enum: RATING_NUMBER,
    default: RATING_NUMBER.ONE,
  })
  timelineMeeetings: number

  @Column({ type: 'text', nullable: true })
  timelineMeeetingsReason: string | null

  @Column({
    type: 'enum',
    enum: RATING_NUMBER,
    default: RATING_NUMBER.ONE,
  })
  costing: number

  @Column({ type: 'text', nullable: true })
  costingReason: string | null

  @Column({
    type: 'enum',
    enum: RATING_NUMBER,
    default: RATING_NUMBER.ONE,
  })
  experince: number

  @Column({ type: 'text', nullable: true })
  experinceReason: string | null
}
