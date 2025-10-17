import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { CatalogueCategory } from "./CatalogueCategory";
import { Catalogue } from "./Catalogue";
import { ProductType } from "./ProductType";

@Entity("catalogue_type")
export class CatalogueType {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  categoryId: number;

  @Column({ default: true })
  isActive: boolean;

  @Column()
  title: string;

  @Column({ nullable: true })
  image: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;

  @ManyToOne(() => CatalogueCategory, (category) => category.catalogueTypes)
  category: CatalogueCategory;

  @OneToMany(() => Catalogue, (catalogue) => catalogue.type)
  catalogues: Catalogue[];

  @OneToMany(() => ProductType, (productType) => productType.catalogueType)
  productTypes: ProductType[];
}
