import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
  } from "typeorm";
  import { User } from "./User";
  import { Role } from "./Role";
  
  export enum INVITATION_STATUS {
    PENDING = "pending",
    ACCEPTED = "accepted",
    EXPIRED = "expired",
    CANCELLED = "cancelled",
  }
  
  @Entity("invitation_tokens")
  export class InvitationToken {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ unique: true })
    token: string;
  
    @Column()
    email: string;
  
    @Column()
    firstName: string;
  
    @Column({ nullable: true })
    lastName: string;
  
    @Column({
      type: "enum",
      enum: INVITATION_STATUS,
      default: INVITATION_STATUS.PENDING,
    })
    status: INVITATION_STATUS;
  
    @Column({ type: "timestamp" })
    expiresAt: Date;
  
    @ManyToOne(() => User)
    @JoinColumn({ name: "invited_by_user_id" })
    invitedBy: User;
  
    @Column({ name: "invited_by_user_id" })
    invitedByUserId: number;
  
    @ManyToOne(() => Role)
    @JoinColumn({ name: "role_id" })
    role: Role;
  
    @Column({ name: "role_id" })
    roleId: number;
  
    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: "accepted_by_user_id" })
    acceptedByUser: User;
  
    @Column({ name: "accepted_by_user_id", nullable: true })
    acceptedByUserId: number;
  
    @Column({ type: "timestamp", nullable: true })
    acceptedAt: Date;
  
    @CreateDateColumn()
    createdAt: Date;
  }