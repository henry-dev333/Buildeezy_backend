import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "./User";
import { ReferenceData } from "./ReferenceData";

@Entity("profile_skills")
export class ProfileSkill {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, (user) => user.profileSkills, {
      onDelete: "CASCADE",
  })
  user: User;

  @ManyToOne(() => ReferenceData, { nullable: false })
  @JoinColumn({ name: "skill_id" })
  skill: ReferenceData;
}
