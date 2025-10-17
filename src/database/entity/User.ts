import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
  ManyToOne,
  JoinColumn,
  ManyToMany,
} from "typeorm";
import { ClientAdditionalInfo } from "./ClientAdditionalInfo";
import { ContractorAdditionalInfo } from "./ContractorAdditionalInfo";
import { SpecialistAdditionalInfo } from "./SpecialistAdditionalInfo";
import { VendorAdditionalInfo } from "./VendorAdditionalInfo";
import { PastClients } from "./PastClients";
import { UserVeriffSessions } from "./UserVeriffSessions";
import { ReactivateRequest } from "./ReactivateRequest";
import { Job } from "./Job";
import { Bid } from "./Bids";
import { Rating } from "./Rating";
import { Advertisement } from "./Advertisement";
import { ExternalRating } from "./externalRating";
import { ProfileDesign } from "./ProfileDesign";
import { ProfileCertification } from "./ProfileCertification";
import { ProfileAward } from "./ProfileAwards";
import { ProfileSkill } from "./ProfileSkills";
import { ProfileFaq } from "./ProfileFaq";
import { PortfolioProject } from "./PortfolioProject";
import { Transaction } from "./Transaction";
import { Catalogue } from "./Catalogue";
import { JobContractor } from "./JobContractor";
import { MessageChannels } from "./MessageChannels";
import { UserSettings } from "./UserSettings";
import { Role } from "./Role";
import { Webinar } from "./Webinar";

export enum USER_TYPE {
  CONTRACTER_V2 = "Contracting Companies",
  SPECIALIST_V2 = "Professionals",
  CONTRACTER = "contractor",
  SPECIALIST = "specialist",
  VENDOR = "vendor",
  CLIENT = "client",
  ADMIN = "admin",
}

export enum STATUS {
  REGISTERED = 0,
  UNVERIFIED = 1,
  VERIFIED = 2,
  DEACTIVETED = 3,
  BANNED = 4,
}
@Entity("user")
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  firstName: string;

  @Column({ nullable: true })
  lastName: string | null;

  @Column({ unique: true })
  email: string;

  @Column({
    type: "enum",
    enum: USER_TYPE,
    default: USER_TYPE.CLIENT,
  })
  userType: string;

  @Column({ nullable: true })
  providerId: string | null;

  @Column({ nullable: true })
  jobTypePreference: string | null;

  @Column({ nullable: true })
  providerType: string | null;

  @Column({ type: "json", nullable: true })
  country: object | null;

  @Column({ type: "json", nullable: true })
  city: object | null;

  @Column({ unique: true })
  phoneNumber: string;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({ type: "timestamp", nullable: true })
  emailVerifiedAt: Date;

  @Column()
  password: string;

  @Column({ nullable: true })
  avatar: string | null;

  @Column({
    type: "enum",
    enum: STATUS,
    default: STATUS.REGISTERED,
  })
  status: number;

  @ManyToMany(() => Webinar, (webinar) => webinar.registeredUsers)
  registeredWebinars: Webinar[];

  @Column({ nullable: true })
  otherCategory: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ default: true })
  isPasswordChanged: boolean;

  @Column({ default: false })
  isVerified: boolean;

  @Column({ nullable: true })
  stripeAccountId: string;

  @Column({ default: true })
  stripeAccountActive: boolean;

  @ManyToOne(() => User)
  @JoinColumn({ name: "invited_by_user_id" })
  invitedBy: User;

  @Column({ name: "invited_by_user_id", nullable: true })
  invitedByUserId: number;

  @OneToMany(() => User, (user) => user.invitedBy)
  invitedUsers: User[];

  /** Which clientAdditionalInfo this user belongs to */
  @OneToOne(
    (_type) => ClientAdditionalInfo,
    (clientAdditionalInfo) => clientAdditionalInfo.user
  )
  clientAdditionalInfo: ClientAdditionalInfo | null;

  /** Which contractorAdditionalInfo this user belongs to */
  @OneToOne(
    (_type) => ContractorAdditionalInfo,
    (contractorAdditionalInfo) => contractorAdditionalInfo.user
  )
  contractorAdditionalInfo: ContractorAdditionalInfo | null;

  /** Which specialistAdditionalInfo this user belongs to */
  @OneToOne(
    (_type) => SpecialistAdditionalInfo,
    (specialistAdditionalInfo) => specialistAdditionalInfo.user
  )
  specialistAdditionalInfo: SpecialistAdditionalInfo | null;

  /** Which vendorAdditionalInfo this user belongs to */
  @OneToOne(
    (_type) => VendorAdditionalInfo,
    (vendorAdditionalInfo) => vendorAdditionalInfo.user
  )
  vendorAdditionalInfo: VendorAdditionalInfo | null;

  @OneToMany(() => UserVeriffSessions, (veriffSessions) => veriffSessions.user)
  veriffSessions: UserVeriffSessions[];

  @OneToOne(
    (_type) => ReactivateRequest,
    (reactiveRequest) => reactiveRequest.user
  )
  reactiveRequest: ReactivateRequest | null;

  @OneToMany(() => PastClients, (pastClient) => pastClient.user)
  pastClients: PastClients[];

  @OneToMany(() => Job, (job) => job.author)
  jobs: Job[];

  @OneToMany(() => Bid, (bid) => bid.author)
  bids: Bid[];

  @OneToMany(() => Job, (job) => job.contractor)
  contracts: Job[];

  @OneToMany(() => Rating, (rating) => rating.client)
  clientRatings: Rating[];

  @OneToMany(() => Rating, (rating) => rating.contractor)
  contractorRatings: Rating[];

  @OneToMany(() => ExternalRating, (rating) => rating.author)
  externalRatings: ExternalRating[];

  @OneToMany(() => Advertisement, (ad) => ad.author)
  advertisements: Advertisement[];

  /** Relationship with ProfileDesign */
  @OneToOne(() => ProfileDesign, (profileDesign) => profileDesign.user, {
    cascade: true,
  })
  profileDesign: ProfileDesign;

  /** Relationship with ProfileCertifications */
  @OneToMany(
    () => ProfileCertification,
    (profileCertification) => profileCertification.user,
    { cascade: true }
  )
  profileCertifications: ProfileCertification[];

  /** Relationship with ProfileAwards */
  @OneToMany(() => ProfileAward, (profileAward) => profileAward.user, {
    cascade: true,
  })
  profileAwards: ProfileAward[];

  /** Relationship with ProfileSkills */
  @OneToMany(() => ProfileSkill, (profileSkill) => profileSkill.user, {
    cascade: true,
  })
  profileSkills: ProfileSkill[];

  /** Relationship with ProfileFaq */
  @OneToMany(() => ProfileFaq, (profileFaq) => profileFaq.user, {
    cascade: true,
  })
  profileFaqs: ProfileFaq[];

  /** Relationship with PortfolioProject */
  @OneToMany(() => PortfolioProject, (project) => project.user, {
    cascade: true,
  })
  portfolioProjects: PortfolioProject[];

  @OneToMany(() => Transaction, (transaction) => transaction.user)
  transactions: Transaction[];

  @OneToMany(() => Catalogue, (catalogue) => catalogue.user)
  catalogues: Catalogue[];

  @OneToMany(() => JobContractor, (jc) => jc.contractor)
  contractorJobs: JobContractor[];

  @OneToMany(() => ReactivateRequest, (request) => request.user)
  reactivateRequests: ReactivateRequest[];

  @OneToMany(
    () => MessageChannels,
    (channel) => channel.user1Id || channel.user2Id
  )
  messageChannels: MessageChannels[];

  @OneToOne((_type) => UserSettings, (userSettings) => userSettings.user)
  userSettings: UserSettings | null;

  @ManyToOne(() => Role, (role) => role.users, {
    nullable: true,
  })
  @JoinColumn({ name: "role_id" })
  role: Role;

  @Column({ name: "role_id", nullable: true })
  roleId: number;

  // New Paystack fields
  @Column({ nullable: true })
  paystackCustomerId: string;

  @Column({ nullable: true })
  paystackRecipientCode: string;

  @Column({ nullable: true })
  paystackSubaccountCode: string;

  // Bank details for payouts
  @Column({ nullable: true })
  bankName: string;

  @Column({ nullable: true })
  bankCode: string;

  @Column({ nullable: true })
  accountNumber: string;

  @Column({ nullable: true })
  accountName: string;

  @Column({ nullable: true, type: "json" })
  startButtonPayoutSettings: {
    preferredMethod: "bank" | "mobile_money"; // User's preferred payout method
    currency: string; // NGN, GHS, KES, etc.
    country: string; // Nigeria, Ghana, Kenya, etc.

    // Bank details (for bank transfers)
    bankDetails?: {
      bankCode: string;
      accountNumber: string;
      accountName: string;
      verified: boolean;
      verifiedAt?: Date;
    };

    // Mobile money details
    mobileMoneyDetails?: {
      MNO: string; // MTN, AIRTEL, VODAFONE, etc.
      msisdn: string; // Phone number
      recipientFirstName?: string;
      recipientLastName?: string;
      verified: boolean;
    };
  } | null;

  @Column({ nullable: true })
  startButtonPayoutEnabled: boolean; // Whether user has set up payouts

  @Column({ nullable: true, type: "json" })
  startButtonPayoutHistory: Array<{
    transferId: string;
    amount: number;
    currency: string;
    method: "bank" | "mobile_money";
    status: string;
    createdAt: Date;
    completedAt?: Date;
  }> | null;

  @Column({ nullable: true, type: "float" })
  profileCompletionPercentage: number | null;
}
