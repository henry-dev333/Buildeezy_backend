import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from "typeorm";
import { CatalogueCategory } from "./CatalogueCategory";
import { CatalogueType } from "./CatalogueType";
import { CatalogueImage } from "./CatalogueImage";
import { CatalogueReview } from "./CatalogueReview";
import { User } from "./User";

@Entity("catalogue")
export class Catalogue {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column()
  categoryId: number;

  @Column()
  typeId: number;

  @Column()
  title: string;

  @Column({ default: true })
  isActive: boolean;

  @Column("text")
  description: string;
   @Column("text")
  productname: string;

  @Column({ nullable: true })
  productInformationFile: string;

  @Column("decimal")
  price: number;

  @Column({ default: 0 })
  buildeezyPoint: number;

  @Column("decimal")
  promotionPrice: number;

  @Column("decimal", { default: 0 })
  averageRatings: number;

  @Column("int", { default: 0 })
  totalRatings: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;

  @OneToMany(() => CatalogueImage, (image) => image.catalogue)
  images: CatalogueImage[];

  @OneToMany(() => CatalogueReview, (review) => review.catalogue)
  reviews: CatalogueReview[];

  @ManyToOne(() => CatalogueCategory, (category) => category)
  @JoinColumn({ name: "category_id" })
  category: CatalogueCategory;

  @ManyToOne(() => CatalogueType, (type) => type.catalogues)
  @JoinColumn({ name: "type_id" })
  type: CatalogueType;

  @ManyToOne(() => User, (user) => user.catalogues)
  @JoinColumn({ name: "user_id" })
  user: User;
}
