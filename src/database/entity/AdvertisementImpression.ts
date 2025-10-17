// database/entity/AdvertisementImpression.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  Index,
  BeforeInsert,
  Unique,
} from "typeorm";
import { Advertisement } from "./Advertisement";
import { User } from "./User";

@Entity("advertisement_impressions")
@Unique(["advertisementId", "userId"]) // Ensure one impression per user per ad
export class AdvertisementImpression {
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

  @BeforeInsert()
  protected beforeInsert() {
    this.createdAt = new Date();
  }
}