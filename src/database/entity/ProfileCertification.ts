import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "./User";
import { ReferenceData } from "./ReferenceData";

@Entity("profile_certifications")
export class ProfileCertification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, (user) => user.profileCertifications, {
      onDelete: "CASCADE",
  })
  user: User;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @ManyToOne(() => ReferenceData, { nullable: false })
  @JoinColumn({ name: "organizationId" })
  organization: ReferenceData;

  @Column({ type: "int", nullable: true })
  year: number;
}
