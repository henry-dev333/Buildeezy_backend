import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from "typeorm";
import { CatalogueType } from "./CatalogueType";

@Entity({ name: "product_type" })
export class ProductType {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "catalogue_type_id" })
  catalogueTypeId: number;

  @Column({ name: "product_type", length: 100 })
  productType: string;

  @ManyToOne(() => CatalogueType, (type) => type.id, { onDelete: 'CASCADE' })
  @JoinColumn({ name: "catalogue_type_id" })
  catalogueType: CatalogueType;
}
