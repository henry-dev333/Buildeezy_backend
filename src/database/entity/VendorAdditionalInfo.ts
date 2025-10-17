import {
  Entity,
  Column,
  JoinColumn,
  OneToOne,
  CreateDateColumn,
  UpdateDateColumn,
  PrimaryColumn,
} from 'typeorm'
import { User } from './User'

@Entity()
export class VendorAdditionalInfo {
  @PrimaryColumn()
  userId: number

  @OneToOne(() => User, (user) => user.vendorAdditionalInfo, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User

  @Column({ type: 'json', nullable: true })
  sellingProductType: string[]

  @Column({ type: 'json', nullable: true })
  preferContactedTime: string[] | null

  @Column({ nullable: true })
  category: string | null

  @Column({ default: 'no' })
  isDeliver: string

  @Column({ nullable: true })
  verificationType: string | null

  @Column({ nullable: true })
  verificationDoc: string | null

  @Column({ type: 'json', nullable: true })
  companyDetails: any | null

  @Column({ type: 'json', nullable: true })
  contactType: string[]

  @Column({ type: 'json', nullable: true })
  openingHours: any | null

  @Column({ type: 'json', nullable: true })
  currency: string[]

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
