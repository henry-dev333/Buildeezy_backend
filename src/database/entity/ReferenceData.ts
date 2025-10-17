import { Entity, PrimaryGeneratedColumn, Column, Index } from "typeorm";

@Entity("reference_data")
@Index(["type", "label"], { unique: true })
export class ReferenceData {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "varchar", length: 50 })
    type: string;

    @Column({ type: "varchar", length: 255 })
    label: string;

    @Column({ type: "text", nullable: true })
    description: string;

    @Column({ type: "json", nullable: true })
    extraData: any;
}
