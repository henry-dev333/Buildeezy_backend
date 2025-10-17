import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm'
import { User } from './User'

@Entity()
export class UserVeriffSessions {
  @PrimaryGeneratedColumn()
  id: number

  @Column()
  userId: number

  @Column()
  sessionId: string

  @Column({ type: 'text' })
  sessionUrl: string

  @Column({ type: 'text' })
  sessionToken: string

  @Column({ nullable: true })
  status: string | null

  @Column({ nullable: true })
  responseCode: string | null

  @Column({ nullable: true })
  reasonCode: string | null

  @Column({ nullable: true })
  reason: string | null

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  @ManyToOne((_type) => User, (user) => user.veriffSessions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User
}
