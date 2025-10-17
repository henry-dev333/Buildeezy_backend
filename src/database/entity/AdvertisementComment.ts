import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  Index,
  BeforeInsert,
  UpdateDateColumn,
  BeforeUpdate,
} from "typeorm";
import { Advertisement } from "./Advertisement";
import { User } from "./User";

@Entity("advertisement_comments")
export class AdvertisementComment {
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

  @Column({ name: 'user_id' })
  userId: number;

  @Column()
  comment: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Automatic timestamps
  @BeforeInsert()
  setCreateDate() {
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  @BeforeUpdate()
  setUpdateDate() {
    this.updatedAt = new Date();
  }
}
