import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { Catalogue } from "./Catalogue";

@Entity("catalogue_images")
export class CatalogueImage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  catalogueId: number;

  @ManyToOne(() => Catalogue, (catalogue) => catalogue.images)
  @JoinColumn({ name: "catalogue_id" })
  catalogue: Catalogue;

  @Column()
  imageUrl: string;

  @Column({ default: false })
  isPrimary: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
