import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
} from "typeorm";
import { User } from "./User";

@Entity("profile_awards")
export class ProfileAward {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, (user) => user.profileAwards, {
      onDelete: "CASCADE",
  })
  user: User;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "int", nullable: true })
  year: number;
}