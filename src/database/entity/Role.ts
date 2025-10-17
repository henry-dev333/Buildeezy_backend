import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToMany,
  JoinTable,
} from "typeorm";
import { User } from "./User";
import { Permission } from "./Permission";

export enum ADMIN_ROLE_TYPE {
  SUPER_ADMIN = "Super Admin",
  MANAGER = "Manager",
  ADMIN = "Admin", 
  MARKETING = "Marketing",
}

// NEW: Client/Vendor role types
export enum CLIENT_ROLE_TYPE {
  OWNER = "Owner",
  MANAGER = "Manager",
  TEAM_LEAD = "Team Lead",
  MEMBER = "Member",
  VIEWER = "Viewer",
  PROJECT_MANAGER = "Project Manager",
  FINANCE_MANAGER = "Finance Manager",
}

export type ROLE_TYPE = ADMIN_ROLE_TYPE | CLIENT_ROLE_TYPE;

@Entity("roles")
export class Role {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column({
    type: "enum",
    enum: { ...ADMIN_ROLE_TYPE, ...CLIENT_ROLE_TYPE },
  })
  type: ROLE_TYPE;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({
    type: "enum",
    enum: ["admin", "user"],
    default: "admin"
  })
  scope: "admin" | "user";

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => User, (user) => user.role)
  users: User[];

  @ManyToMany(() => Permission, (permission) => permission.roles, {
    cascade: true,
  })
  @JoinTable({
    name: "role_permissions",
    joinColumn: { name: "role_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "permission_id", referencedColumnName: "id" },
  })
  permissions: Permission[];
}