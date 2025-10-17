import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  Index,
  BeforeInsert,
} from "typeorm";
import { Advertisement } from "./Advertisement";
import { User } from "./User";

@Entity("advertisement_likes")
export class AdvertisementLike {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Advertisement, { onDelete: "CASCADE" })
  advertisement: Advertisement;

  @Column({ type: "uuid" })
  @Index()
  advertisementId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @Index()
  user: User;

  @Column()
  userId: number;

  @CreateDateColumn()
  createdAt: Date;

  // Automatic timestamps
  @BeforeInsert()
  protected beforeInsert() {
    this.createdAt = new Date();
  }
}
