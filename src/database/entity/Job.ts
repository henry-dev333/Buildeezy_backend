import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  OneToOne,
  Index,
} from "typeorm";
import { User } from "./User";
import { Bid } from "./Bids";
import { Rating } from "./Rating";
import { PastClients } from "./PastClients";
import { Milestone } from "./Milestone";
import { PortfolioProject } from "./PortfolioProject";
import { JobContractor } from "./JobContractor";
import { BidInvitation } from "./BidInvitation";
import { Documents } from './Documents'

export enum STATE {
  ACTIVE = "active",
  FILLED = "filled",
  DRAFT = "draft",
  COMPLETED = "completed",
}

@Entity()
export class Job {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({
    type: "enum",
    enum: STATE,
    default: STATE.ACTIVE,
  })
  state: string;

  @Column({ type: "text", nullable: true })
  title: string | null;

  @Column({ type: "text", nullable: true })
  address: string;

  @Column()
  budget: string;

  @Column({ nullable: true })
  currency: string;

  @Column({ type: "json", nullable: true })
  country: object | null;

  @Column({ type: "json", nullable: true })
  city: object | null;

  @Column({ nullable: true })
  startTimePreference: string | null;

  @Column({ nullable: true })
  jobsToBeDone: string | null;

  @Column({ type: "text", nullable: true })
  otherJobsToBeDone: string | null;

  @Column({ type: "json", nullable: true })
  specifyDetails: string[] | null;

  @Column({ type: "text", nullable: true })
  comments: string | null;

  @Column({ type: "json", nullable: true })
  documents: string[] | null;

  @Column({ nullable: true })
  newConstruction: string | null;

  @Column({ nullable: true })
  roofPainting: string | null;

  @Column({ type: "text", nullable: true })
  otherSpecifyDetails: string | null;

  @Column({ nullable: true })
  roomsAffected: string | null;

  @Column({ nullable: true })
  units: string | null;

  @Column({ type: "text", nullable: true })
  otherUnitsDetails: string | null;

  @Column({ nullable: true })
  areaSize: string | null;

  @Column({ nullable: true })
  areaLocation: string | null;

  @Column({ nullable: true })
  estimatedItems: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column()
  authorId: number;

  @Column({ nullable: true }) 
  description: string | null;
  
  @ManyToOne((_type) => User, (user) => user.jobs, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "author_id" })
  author: User;

  @OneToMany(() => Bid, (bid) => bid.job)
  bids: Bid[];

  // Keep these temporarily // remove after stable.
  @Column({ nullable: true })
  contractorId: number | null;

  @ManyToOne((_type) => User, { nullable: true })
  @JoinColumn({ name: "contractor_id" })
  contractor: User | null;
  // Keep these temporarily // remove after stable.

  @OneToOne(() => Rating, (rating) => rating.job)
  rating: Rating;

  @OneToOne((_type) => PastClients, (pastClient) => pastClient.job)
  pastClient: PastClients | null;

  @Index()
  @Column({ type: "timestamp", nullable: true, precision: 3 })
  pinnedAt: Date | null;

  @OneToMany(() => Milestone, (milestone) => milestone.job)
  milestones: Milestone[];

  @OneToMany(() => PortfolioProject, (project) => project.jobLink)
  portfolioProjects: PortfolioProject[];

  @OneToMany(() => JobContractor, (jc) => jc.job)
  jobContractors: JobContractor[];

  @OneToMany(() => BidInvitation, (bidInvitation) => bidInvitation.job)
  bidInvitations: BidInvitation[];

  @OneToMany(() => Documents, (jc) => jc.job)
  document: Documents[];
}
