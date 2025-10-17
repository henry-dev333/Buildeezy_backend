import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Unique,
  Index,
} from 'typeorm'
import { Job } from './Job'
import { User } from './User'

export enum RATING_NUMBER {
  ONE = 1,
  TWO = 2,
  THREE = 3,
  FOUR = 4,
  FIVE = 5,
}

export enum REVIEW_TYPE {
  CLIENT_REVIEWING_CONTRACTOR = 'client_reviewing_contractor',
  CONTRACTOR_REVIEWING_CLIENT = 'contractor_reviewing_client',
}

// Define interfaces for location data
export interface CountryData {
  name: string;
  flag?: string;
  isoCode?: string;
  currency?: string;
  latitude?: string;
  longitude?: string;
  phoneCode?: string;
  timezones?: any[];
}

export interface CityData {
  name: string;
  latitude?: string;
  longitude?: string;
  stateCode?: string;
  countryCode?: string;
}

@Entity()
@Unique('UQ_rating_author_target_job_type', ['authorId', 'targetId', 'jobId', 'reviewType'])
@Index('IDX_rating_author_target', ['authorId', 'targetId'])
@Index('IDX_rating_job_type', ['jobId', 'reviewType'])
export class Rating {
  @PrimaryGeneratedColumn()
  id: number

  // NEW: Review type to distinguish between client and contractor reviews
  @Column({
    type: 'enum',
    enum: REVIEW_TYPE,
    default: REVIEW_TYPE.CLIENT_REVIEWING_CONTRACTOR,
  })
  reviewType: REVIEW_TYPE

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

  @Column({ type: 'text', nullable: true })
  likes: string | null

  @Column({ type: 'text', nullable: true })
  dislikes: string | null

  // UPDATED: Author of the review (person giving the review)
  @Column({ nullable: true })
  authorId: number | null

  @ManyToOne((_type) => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id' })
  author: User | null

  // UPDATED: Target of the review (person being reviewed)
  @Column({ nullable: true })
  targetId: number | null

  @ManyToOne((_type) => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'target_id' })
  target: User | null

  // DEPRECATED: Keep for backward compatibility
  @Column({ nullable: true })
  clientId: number | null

  @ManyToOne((_type) => User, (user) => user.clientRatings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'client_id' })
  client: User | null

  @Column({ nullable: true })
  jobId: string | null

  @OneToOne((_type) => Job, (job) => job.rating, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_id' })
  job: Job | null

  // DEPRECATED: Keep for backward compatibility
  @Column({ nullable: true })
  contractorId: number | null

  @ManyToOne((_type) => User, (user) => user.contractorRatings, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'contractor_id' })
  contractor: User | null

  // Temporary contractor fields
  @Column({ nullable: true })
  tempContractorId: number | null

  @Column({ nullable: true })
  tempContractorEmail: string | null

  @Column({ nullable: true })
  tempContractorFirstName: string | null

  @Column({ nullable: true })
  tempContractorLastName: string | null

  // Date fields
  @Column({ type: 'date', nullable: true })
  startDate: Date | null

  @Column({ type: 'date', nullable: true })
  endDate: Date | null

  // Other fields
  @Column({ nullable: true })
  cost: string | null

  @Column({ type: 'json', nullable: true })
  services: string[] | null

  // Location fields with proper types
  @Column({ type: 'json', nullable: true })
  country: CountryData | null

  @Column({ type: 'json', nullable: true })
  city: CityData | null
  
  // Status fields
  @Column({ type: 'boolean', default: false })
  isPending: boolean

  // Custom details fields
  @Column({ type: 'text', nullable: true })
  customJobDetails: string | null

  @Column({ type: 'text', nullable: true })
  customServiceDetails: string | null

  @Column({ type: 'boolean', default: false })
  highlight: boolean

  @CreateDateColumn()
  createdAt: Date
    
  @UpdateDateColumn()
  updatedAt: Date
}