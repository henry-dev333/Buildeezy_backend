import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Transaction } from "./Transaction";
import { User } from "./User";
import { Webinar } from "./Webinar";

export enum AD_STATE {
  ACTIVE = "active",
  EXPIRED = "expired",
  PENDING = "pending",
  FLAGGED = "flagged",
}

@Entity()
export class Advertisement {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({
    type: "enum",
    enum: AD_STATE,
    default: AD_STATE.PENDING,
  })
  state: string;

  @Column({ nullable: true })
  adType: string | null;

  @Column({ nullable: true })
  businessName: string | null;

  @Column({ type: "text", nullable: true })
  headline: string | null;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({ nullable: true })
  duration: string | null;

  @Column({ type: "timestamp", precision: 3, nullable: true })
  startAt: Date | null;

  @Column({ type: "timestamp", precision: 3, nullable: true })
  expireAt: Date | null;

  @Column({ type: "json", nullable: true })
  audience: string[] | null;

  @Column({ type: "json", nullable: true })
  professionalType: string[] | null;

  @Column({ type: "json", nullable: true })
  documents: string[] | null;

  @Column({ nullable: true })
  url: string;

  @Column({ nullable: true })
  logo: string | null;

  @Column({ nullable: true })
  totalDays: number | null;

  // Keep these in USD for internal consistency
  @Column({ nullable: true })
  totalBudget: number | null;

  @Column({ nullable: true })
  totalServiceFees: number | null;

  // NEW CURRENCY FIELDS
  @Column({
    nullable: true,
    type: "decimal",
    precision: 10,
    scale: 2,
    name: "local_currency_amount",
  })
  localCurrencyAmount: number | null;

  @Column({
    nullable: true,
    length: 3,
    name: "payment_currency",
  })
  paymentCurrency: string | null;

  @Column({
    nullable: true,
    type: "decimal",
    precision: 10,
    scale: 6,
    name: "exchange_rate",
  })
  exchangeRate: number | null;

  @Column({ nullable: true })
  paymentId: string;

  @Column({ nullable: true })
  paymentMethodProvider: string | null;

  @Column({ nullable: true, type: "json" })
  paymentData: any | null;

  @Column({ nullable: true, type: "json" })
  paymentDetailRequest: any | null;

  @Column({ nullable: true })
  paymentStatus: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column()
  authorId: number;

  @Column({ nullable: true })
  banner: string | null;

  @Column({ nullable: true })
  theme: string | null;

  @Column({ nullable: true })
  font: string | null;

  @Column({ type: "text", nullable: true })
  approach: string | null;

  @Column({ type: "text", nullable: true })
  highlightReview: string | null;

  @Column({ nullable: true })
  callToAction: string | null;

  @Column({ type: "boolean", nullable: true, default: false })
  displayOnDashboard: boolean | null;

  @Column({ type: "json", nullable: true })
  faq:
    | {
        question: string;
        answer: string;
        displayOrder: number;
      }[]
    | null;

  @Column({ type: "json", nullable: true })
  reason: 
    | {
      [key: string]: string;
    } | null;

  @ManyToOne((_type) => User, (user) => user.advertisements, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "author_id" })
  author: User;

  @ManyToOne(() => Webinar, (webinar) => webinar.advertisementId, {
    nullable: true,
  })
  @JoinColumn({ name: "webinar_id" })
  webinar: Webinar;
  /** Optional relationship with Transaction */
  @OneToMany(() => Transaction, (transaction) => transaction.advertisement, {
    cascade: true,
    nullable: true,
  })
  transactions: Transaction[] | null;

  // HELPER METHODS for currency display
  getDisplayAmount(): { amount: number; currency: string; symbol: string } {
    if (this.localCurrencyAmount && this.paymentCurrency) {
      const symbols = {
        GHS: "₵",
        KES: "KSh",
        UGX: "USh",
        NGN: "₦",
        USD: "$",
      };

      return {
        amount: this.localCurrencyAmount,
        currency: this.paymentCurrency,
        symbol: symbols[this.paymentCurrency] || this.paymentCurrency,
      };
    }

    // Fallback to USD
    const totalUSD = (this.totalBudget || 0) + (this.totalServiceFees || 0);
    return {
      amount: totalUSD,
      currency: "USD",
      symbol: "$",
    };
  }

  getCurrencyBreakdown(): {
    originalUSD: number;
    localAmount?: number;
    currency: string;
    exchangeRate?: number;
  } {
    const originalUSD = (this.totalBudget || 0) + (this.totalServiceFees || 0);

    return {
      originalUSD,
      localAmount: this.localCurrencyAmount || undefined,
      currency: this.paymentCurrency || "USD",
      exchangeRate: this.exchangeRate || undefined,
    };
  }

  getFormattedDisplayAmount(): string {
    const { amount, symbol, currency } = this.getDisplayAmount();
    return `${symbol}${amount} ${currency}`;
  }
}
