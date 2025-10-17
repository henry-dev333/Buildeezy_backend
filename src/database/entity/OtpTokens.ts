import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm'
@Entity()
export class OtpTokens {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ type: 'text' })
  family: string

  @CreateDateColumn()
  createdAt: Date
}
