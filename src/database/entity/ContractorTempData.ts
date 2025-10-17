import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  Index,
  JoinColumn,
} from "typeorm";
import { User } from "./User";

export enum TEMP_CONTRACTOR_STATUS {
  PENDING = "pending",
  COMPLETED = "completed",
  EXPIRED = "expired",
}

@Entity("contractor_temp_data")
export class ContractorTempData {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column()
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  city: string;

  @Column({ nullable: true })
  country: string;

  @ManyToOne(() => User) // Unidirectional relationship with User
  @JoinColumn({ name: 'invited_by_user_id' })
  @Index() // Add index for better query performance
  invitedBy: User;

  @Column({ name: 'invited_by_user_id' }) // Foreign key to user(id)
  @Index() // Add index for better query performance
  invitedByUserId: number;

  @Column({
    type: "enum",
    enum: TEMP_CONTRACTOR_STATUS,
    default: TEMP_CONTRACTOR_STATUS.PENDING,
  })
  status: string;

  @Column({ unique: true })
  token: string;

  @Column()
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
