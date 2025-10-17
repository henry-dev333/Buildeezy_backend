import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Advertisement } from "./Advertisement";
import { User } from "./User";

@Entity()
export class Webinar {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  type: string;

  @Column()
  title: string;

  @Column({ nullable: true })
  description: string;

  @Column()
  startDate: Date;

  @Column()
  timeZone: string;

  @Column()
  callId: string;

  @Column()
  chatId: string;

  @Column({ type: "json", nullable: true })
  streamData: any | null;

  @Column({ type: "json", nullable: true })
  streamChatData: any | null;

  @Column({ nullable: true })
  totalParticipants: number;

  @Column({ nullable: true })
  totalDurationInMinutes: number;

  @Column({ nullable: true })
  totalFees: number;

  @Column({ nullable: true })
  totalServicesFees: number;

  @Column({ nullable: true })
  paymentId: string;

  @Column({ nullable: true, type: "json" })
  paymentData: any | null;

  @Column({ nullable: true })
  paymentMethodProvider: string;

  @Column({ nullable: true, type: "json" })
  paymentDetailRequest: any | null;

  @Column({ nullable: true })
  paymentStatus: string;

  // NEW PAYSTACK SUPPORT FIELDS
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

  @Column({ type: "json", nullable: true })
  audienceTypes: string[] | null;

  @Column({ type: "json", nullable: true })
  professions: string[] | null;

  @Column({ type: "json", nullable: true })
  assets: string[] | null;

  @Column({ nullable: true })
  businessName: string;

  @Column({ nullable: true })
  brandLogo: string;

  @Column({ nullable: true })
  adDurationInDays: number;

  @Column({ nullable: true })
  banner: string;

  @Column({ nullable: true })
  theme: string;

  @Column({ nullable: true })
  fontStyle: string;

  @Column({ type: "text", nullable: true })
  agenda: string;

  @Column({ type: "json", nullable: true })
  faqs: Array<{ question: string; answer: string }> | null;

  @Column({ nullable: true })
  callToAction: string;

  @Column({ nullable: true })
  callToActionUrl: string;

  @OneToMany(() => Advertisement, (advertisement) => advertisement.webinar, {
    onDelete: "CASCADE",
    nullable: true,
  })
  advertisementId: Advertisement | null;

  @ManyToMany(() => User, (user) => user.registeredWebinars)
  @JoinTable({
    name: "webinar_registrations",
    joinColumn: { name: "webinar_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "user_id", referencedColumnName: "id" },
  })
  registeredUsers: User[];

  @Column()
  userId: number;

  @Column()
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // HELPER METHODS for currency display (similar to Advertisement entity)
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
    const totalUSD = (this.totalFees || 0) + (this.totalServicesFees || 0);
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
    const originalUSD = (this.totalFees || 0) + (this.totalServicesFees || 0);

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