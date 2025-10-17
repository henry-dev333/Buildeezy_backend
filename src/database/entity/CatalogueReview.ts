import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "./User"; // Assuming User entity exists
import { Catalogue } from "./Catalogue";

@Entity("catalogue_reviews")
export class CatalogueReview {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => Catalogue, (catalogue) => catalogue.reviews)
  @JoinColumn({ name: "catalogue_id" })
  catalogue: Catalogue;

  @Column("int")
  rating: number;

  @Column("text")
  title: string;

  @Column("text")
  description: string;

  @CreateDateColumn()
  createdAt: Date;
}
