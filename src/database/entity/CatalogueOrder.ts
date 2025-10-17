// database/entity/CatalogueOrder.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from "typeorm";
import { User } from "./User";
import { Catalogue } from "./Catalogue";

@Entity("catalogue_orders")
export class CatalogueOrder {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => User)
  user: User;

  @ManyToOne(() => Catalogue)
  catalogue: Catalogue;

  // ✅ Use "json" for MySQL
  @Column("json")
  items: { id: string; price: number; quantity: number }[];

  @Column("decimal")
  totalAmount: number;

  @Column({ default: "unpaid" })
  paymentStatus: "unpaid" | "paid" | "pending" | "failed" | "cancelled";

  @Column()
  paymentMethodProvider: string;

  @Column({ nullable: true })
  paymentId: string;

  // ✅ Use "json" instead of "jsonb"
  @Column("json", { nullable: true })
  paymentDetailRequest: any;

  // // ✅ Add paymentConfirmedAt to track payment confirmation timestamp
  // @Column({ type: "timestamp", nullable: true })
  // paymentConfirmedAt: Date;
}
