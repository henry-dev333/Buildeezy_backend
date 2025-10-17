import {
  Entity,
  Column,
  OneToOne,
  CreateDateColumn,
  UpdateDateColumn,
  PrimaryColumn,
  JoinColumn,
} from 'typeorm'
import { User } from './User'

@Entity()
export class ClientAdditionalInfo {
  @PrimaryColumn()
  userId: number

  @OneToOne(() => User, (user) => user.clientAdditionalInfo, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User

  @Column({ nullable: true })
  verificationType: string | null

  @Column({ nullable: true })
  verificationDoc: string | null

  @Column({ nullable: true })
  residenceDoc: string | null

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
