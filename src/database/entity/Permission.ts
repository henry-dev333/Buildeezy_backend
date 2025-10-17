import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToMany,
} from "typeorm";
import { Role } from "./Role";

export enum ADMIN_PERMISSION_TYPE {
  // Dashboard permissions
  VIEW_DASHBOARD = "view_dashboard",
  
  // Revenue permissions
  VIEW_REVENUE = "view_revenue",
  MANAGE_REVENUE = "manage_revenue",
  
  // User permissions
  VIEW_USERS = "view_users",
  MANAGE_USERS = "manage_users",
  CREATE_ADMIN_USERS = "create_admin_users",
  CREATE_MANAGER_USERS = "create_manager_users",
  
  // Marketing permissions
  VIEW_MARKETING = "view_marketing",
  MANAGE_MARKETING = "manage_marketing",
  CREATE_POSTS = "create_posts",
  
  // Ads-specific permissions
  VIEW_ADS = "view_ads",
  MANAGE_ADS = "manage_ads",
  APPROVE_ADS = "approve_ads",
  REJECT_ADS = "reject_ads",
  FLAG_ADS = "flag_ads",
  BULK_APPROVE_ADS = "bulk_approve_ads",
  
  // Settings permissions
  VIEW_SETTINGS = "view_settings",
  MANAGE_CATEGORIES = "manage_categories",
  MANAGE_ROLES = "manage_roles",
  
  // Catalogue permissions
  VIEW_CATALOGUE = "view_catalogue",
  MANAGE_CATALOGUE = "manage_catalogue",
  
  // User Management permissions
  VIEW_USER_MANAGEMENT = "view_user_management",
  MANAGE_USER_MANAGEMENT = "manage_user_management",
  
  // Role assignment permissions
  ASSIGN_ROLES = "assign_roles",
  MANAGE_TEAM = "manage_team",
}

// NEW: Client/Vendor permissions for different dashboard pages
export enum CLIENT_PERMISSION_TYPE {
  // Dashboard
  VIEW_CLIENT_DASHBOARD = "view_client_dashboard",
  
  // Jobs permissions
  VIEW_ALL_JOBS = "view_all_jobs",
  POST_JOB = "post_job",
  VIEW_MY_POSTS = "view_my_posts",
  VIEW_MY_BIDS = "view_my_bids",
  VIEW_MY_CONTRACTS = "view_my_contracts",
  VIEW_INVITATIONS = "view_invitations",
  MANAGE_JOBS = "manage_jobs",
  
  // Professionals
  VIEW_PROFESSIONALS = "view_professionals",
  CONTACT_PROFESSIONALS = "contact_professionals",
  
  // Ads permissions
  POST_AD = "post_ad",
  VIEW_MY_ADS = "view_my_ads",
  MANAGE_MY_ADS = "manage_my_ads",
  
  // Ideas
  CREATE_IDEA = "create_idea",
  VIEW_IDEAS = "view_ideas",
  
  // Account management
  MANAGE_BANK_ACCOUNT = "manage_bank_account",
  VIEW_TRANSACTIONS = "view_transactions",
  
  // Messages
  VIEW_MESSAGES = "view_messages",
  SEND_MESSAGES = "send_messages",
  
  // Team management (for vendors)
  CREATE_TEAM = "create_team",
  MANAGE_TEAM_MEMBERS = "manage_team_members",
  ASSIGN_TEAM_ROLES = "assign_team_roles",
  INVITE_TEAM_MEMBERS = "invite_team_members",
  
  // Financial permissions
  VIEW_FINANCIAL_REPORTS = "view_financial_reports",
  MANAGE_PAYMENTS = "manage_payments",
}

// Union type for all permission types
export type PERMISSION_TYPE = ADMIN_PERMISSION_TYPE | CLIENT_PERMISSION_TYPE;

@Entity("permissions")
export class Permission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column({
    type: "enum",
    enum: { ...ADMIN_PERMISSION_TYPE, ...CLIENT_PERMISSION_TYPE },
  })
  type: PERMISSION_TYPE;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ default: "general" })
  category: string; // dashboard, jobs, professionals, ads, ideas, account, messages, etc.

  @Column({
    type: "enum",
    enum: ["admin", "user", "both"],
    default: "admin"
  })
  scope: "admin" | "user" | "both";

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToMany(() => Role, (role) => role.permissions)
  roles: Role[];
}