import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Advertisement } from './Advertisement';
import { User } from './User';
import { Country } from './Country';

export enum ReferenceType {
  ADS = 'ads',
  CATALOG = 'catalog',
  MILESTONE = 'milestone',
}

export type TransactionDirection = 'credit' | 'debit';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  referenceId: string;

  @Column({
    type: 'enum',
    enum: ReferenceType,
  })
  referenceType: ReferenceType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ nullable: true })
  paymentReferenceNumber: string | null;

  @Column({ type: 'varchar', default: 'credit' })
  direction: TransactionDirection;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  /** Relationship with Advertisement */
  @ManyToOne(() => Advertisement, (advertisement) => advertisement.transactions, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'reference_id' })
  advertisement: Advertisement | null;

  /** Relationship with User */
  @ManyToOne(() => User, (user) => user.transactions, {
    onDelete: 'NO ACTION',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  /** Relationship with Country */
  @ManyToOne(() => Country, (country) => country.transactions, {
    onDelete: 'NO ACTION',
    nullable: true,
  })
  @JoinColumn({ name: 'country_id' })
  country: Country | null;
}
