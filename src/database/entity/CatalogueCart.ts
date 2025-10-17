// database/entity/CatalogueCart.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "./User";
import { Catalogue } from "./Catalogue";

@Entity("catalogue_cart")
export class CatalogueCart {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  // Each cart item belongs to one user
  @ManyToOne(() => User, { eager: true }) // eager = auto-fetch user data
  user: User;

  // Each cart item is linked to one catalogue product
  @ManyToOne(() => Catalogue, { eager: true })
  catalogue: Catalogue;

  @Column({ type: "int", default: 1 })
  quantity: number;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  total: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
