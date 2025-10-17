import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    CreateDateColumn,
    UpdateDateColumn,
  } from "typeorm";
  
  export enum CATEGORY_STATUS {
    ACTIVE = 1,
    INACTIVE = 0,
  }
  
  @Entity("category")
  export class Category {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ type: "varchar", length: 255 })
    name: string;
  
    @Column({ type: "varchar", length: 100 })
    type: string;
  
    @Column({
      type: "enum", 
      enum: CATEGORY_STATUS,
      default: CATEGORY_STATUS.ACTIVE,
    })
    status: CATEGORY_STATUS;
  
    @CreateDateColumn()
    createdAt: Date;
  
    @UpdateDateColumn()
    updatedAt: Date;
  }