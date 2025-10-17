import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn
} from "typeorm";
import { User } from './User';

@Entity("user_settings")
export class UserSettings {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  userId: number;

  @OneToOne(() => User, (user) => user.userSettings, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "boolean", default: false })
  isGlobalLocation: boolean;

  @Column({
    type: "enum",
    enum: ["English", "French"],
    default: "English",
  })
  language: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  notificationPreferences: string;

  get notificationPreferencesList(): string[] {
    return this.notificationPreferences?.split(",") ?? [];
  }
}
