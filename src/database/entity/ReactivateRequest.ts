import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "./User";

@Entity()
export class ReactivateRequest {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  userId: number;

  @ManyToOne(() => User, (user) => user.reactivateRequests, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "text" })
  reason: string;
}
