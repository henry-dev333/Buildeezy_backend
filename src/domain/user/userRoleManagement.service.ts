// domain/user/userRoleManagement.service.ts
import { EntityManager, In } from 'typeorm';
import { Role, ADMIN_ROLE_TYPE, CLIENT_ROLE_TYPE } from '../../database/entity/Role';
import { Permission, ADMIN_PERMISSION_TYPE, CLIENT_PERMISSION_TYPE } from '../../database/entity/Permission';
import { User, USER_TYPE, STATUS } from '../../database/entity/User';
import * as bcrypt from 'bcrypt';
import { enhancedInviteTeamMember } from './invitationAcceptance.service';

// Client role permissions mapping
const CLIENT_ROLE_PERMISSIONS_MAP = {
  [CLIENT_ROLE_TYPE.OWNER]: [
    // Full access to everything
    CLIENT_PERMISSION_TYPE.VIEW_CLIENT_DASHBOARD,
    CLIENT_PERMISSION_TYPE.VIEW_ALL_JOBS,
    CLIENT_PERMISSION_TYPE.POST_JOB,
    CLIENT_PERMISSION_TYPE.VIEW_MY_POSTS,
    CLIENT_PERMISSION_TYPE.VIEW_MY_BIDS,
    CLIENT_PERMISSION_TYPE.VIEW_MY_CONTRACTS,
    CLIENT_PERMISSION_TYPE.VIEW_INVITATIONS,
    CLIENT_PERMISSION_TYPE.MANAGE_JOBS,
    CLIENT_PERMISSION_TYPE.VIEW_PROFESSIONALS,
    CLIENT_PERMISSION_TYPE.CONTACT_PROFESSIONALS,
    CLIENT_PERMISSION_TYPE.POST_AD,
    CLIENT_PERMISSION_TYPE.VIEW_MY_ADS,
    CLIENT_PERMISSION_TYPE.MANAGE_MY_ADS,
    CLIENT_PERMISSION_TYPE.CREATE_IDEA,
    CLIENT_PERMISSION_TYPE.VIEW_IDEAS,
    CLIENT_PERMISSION_TYPE.MANAGE_BANK_ACCOUNT,
    CLIENT_PERMISSION_TYPE.VIEW_TRANSACTIONS,
    CLIENT_PERMISSION_TYPE.VIEW_MESSAGES,
    CLIENT_PERMISSION_TYPE.SEND_MESSAGES,
    CLIENT_PERMISSION_TYPE.CREATE_TEAM,
    CLIENT_PERMISSION_TYPE.MANAGE_TEAM_MEMBERS,
    CLIENT_PERMISSION_TYPE.ASSIGN_TEAM_ROLES,
    CLIENT_PERMISSION_TYPE.INVITE_TEAM_MEMBERS,
    CLIENT_PERMISSION_TYPE.VIEW_FINANCIAL_REPORTS,
    CLIENT_PERMISSION_TYPE.MANAGE_PAYMENTS,
  ],
  [CLIENT_ROLE_TYPE.MANAGER]: [
    // Most permissions except financial and team creation
    CLIENT_PERMISSION_TYPE.VIEW_CLIENT_DASHBOARD,
    CLIENT_PERMISSION_TYPE.VIEW_ALL_JOBS,
    CLIENT_PERMISSION_TYPE.POST_JOB,
    CLIENT_PERMISSION_TYPE.VIEW_MY_POSTS,
    CLIENT_PERMISSION_TYPE.VIEW_MY_BIDS,
    CLIENT_PERMISSION_TYPE.VIEW_MY_CONTRACTS,
    CLIENT_PERMISSION_TYPE.VIEW_INVITATIONS,
    CLIENT_PERMISSION_TYPE.MANAGE_JOBS,
    CLIENT_PERMISSION_TYPE.VIEW_PROFESSIONALS,
    CLIENT_PERMISSION_TYPE.CONTACT_PROFESSIONALS,
    CLIENT_PERMISSION_TYPE.POST_AD,
    CLIENT_PERMISSION_TYPE.VIEW_MY_ADS,
    CLIENT_PERMISSION_TYPE.MANAGE_MY_ADS,
    CLIENT_PERMISSION_TYPE.CREATE_IDEA,
    CLIENT_PERMISSION_TYPE.VIEW_IDEAS,
    CLIENT_PERMISSION_TYPE.VIEW_MESSAGES,
    CLIENT_PERMISSION_TYPE.SEND_MESSAGES,
    CLIENT_PERMISSION_TYPE.MANAGE_TEAM_MEMBERS,
    CLIENT_PERMISSION_TYPE.ASSIGN_TEAM_ROLES,
  ],
  [CLIENT_ROLE_TYPE.PROJECT_MANAGER]: [
    CLIENT_PERMISSION_TYPE.VIEW_CLIENT_DASHBOARD,
    CLIENT_PERMISSION_TYPE.VIEW_ALL_JOBS,
    CLIENT_PERMISSION_TYPE.POST_JOB,
    CLIENT_PERMISSION_TYPE.VIEW_MY_POSTS,
    CLIENT_PERMISSION_TYPE.VIEW_MY_CONTRACTS,
    CLIENT_PERMISSION_TYPE.MANAGE_JOBS,
    CLIENT_PERMISSION_TYPE.VIEW_PROFESSIONALS,
    CLIENT_PERMISSION_TYPE.CONTACT_PROFESSIONALS,
    CLIENT_PERMISSION_TYPE.VIEW_MESSAGES,
    CLIENT_PERMISSION_TYPE.SEND_MESSAGES,
  ],
  [CLIENT_ROLE_TYPE.FINANCE_MANAGER]: [
    CLIENT_PERMISSION_TYPE.VIEW_CLIENT_DASHBOARD,
    CLIENT_PERMISSION_TYPE.VIEW_TRANSACTIONS,
    CLIENT_PERMISSION_TYPE.VIEW_FINANCIAL_REPORTS,
    CLIENT_PERMISSION_TYPE.MANAGE_PAYMENTS,
    CLIENT_PERMISSION_TYPE.MANAGE_BANK_ACCOUNT,
    CLIENT_PERMISSION_TYPE.VIEW_MESSAGES,
    CLIENT_PERMISSION_TYPE.SEND_MESSAGES,
  ],
  [CLIENT_ROLE_TYPE.TEAM_LEAD]: [
    CLIENT_PERMISSION_TYPE.VIEW_CLIENT_DASHBOARD,
    CLIENT_PERMISSION_TYPE.VIEW_ALL_JOBS,
    CLIENT_PERMISSION_TYPE.VIEW_MY_POSTS,
    CLIENT_PERMISSION_TYPE.VIEW_MY_BIDS,
    CLIENT_PERMISSION_TYPE.VIEW_MY_CONTRACTS,
    CLIENT_PERMISSION_TYPE.VIEW_PROFESSIONALS,
    CLIENT_PERMISSION_TYPE.VIEW_MESSAGES,
    CLIENT_PERMISSION_TYPE.SEND_MESSAGES,
  ],
  [CLIENT_ROLE_TYPE.MEMBER]: [
    CLIENT_PERMISSION_TYPE.VIEW_CLIENT_DASHBOARD,
    CLIENT_PERMISSION_TYPE.VIEW_ALL_JOBS,
    CLIENT_PERMISSION_TYPE.VIEW_MY_BIDS,
    CLIENT_PERMISSION_TYPE.VIEW_PROFESSIONALS,
    CLIENT_PERMISSION_TYPE.VIEW_MESSAGES,
    CLIENT_PERMISSION_TYPE.SEND_MESSAGES,
  ],
  [CLIENT_ROLE_TYPE.VIEWER]: [
    CLIENT_PERMISSION_TYPE.VIEW_CLIENT_DASHBOARD,
    CLIENT_PERMISSION_TYPE.VIEW_ALL_JOBS,
    CLIENT_PERMISSION_TYPE.VIEW_PROFESSIONALS,
    CLIENT_PERMISSION_TYPE.VIEW_MESSAGES,
  ],
};

// Assign role to user
export function assignRoleToUser({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    roleId,
    assignedBy,
  }: {
    userId: number;
    roleId: number;
    assignedBy: number; // ID of the user making the assignment
  }) => {
    // Get the user who is making the assignment
    const assigningUser = await entityManager.findOne(User, {
      where: { id: assignedBy },
      relations: ['role', 'role.permissions'],
    });

    if (!assigningUser) {
      throw new Error('Assigning user not found');
    }

    // Get the target user
    const targetUser = await entityManager.findOne(User, {
      where: { id: userId },
    });

    if (!targetUser) {
      throw new Error('Target user not found');
    }

    // Get the role to be assigned
    const role = await entityManager.findOne(Role, {
      where: { id: roleId },
      relations: ['permissions'],
    });

    if (!role) {
      throw new Error('Role not found');
    }

    // Permission checks
    const canAssignRole = await checkRoleAssignmentPermission({
      assigningUser,
      targetUser,
      role,
    });

    if (!canAssignRole.allowed) {
      throw new Error(canAssignRole.reason);
    }

    // Assign the role
    targetUser.roleId = roleId;
    await entityManager.save(targetUser);

    return {
      success: true,
      message: 'Role assigned successfully',
      user: {
        id: targetUser.id,
        email: targetUser.email,
        firstName: targetUser.firstName,
        lastName: targetUser.lastName,
        roleId: targetUser.roleId,
        roleName: role.name,
      },
    };
  };
}

// Check if user can assign a specific role
async function checkRoleAssignmentPermission({
  assigningUser,
  targetUser,
  role,
}: {
  assigningUser: User;
  targetUser: User;
  role: Role;
}) {
  // Super admin can assign any role
  if (assigningUser.userType === USER_TYPE.ADMIN && 
      assigningUser.role?.type === ADMIN_ROLE_TYPE.SUPER_ADMIN) {
    return { allowed: true };
  }

  // Admin users with ASSIGN_ROLES permission can assign admin roles
  if (assigningUser.userType === USER_TYPE.ADMIN && 
      assigningUser.role?.permissions?.some(p => p.type === ADMIN_PERMISSION_TYPE.ASSIGN_ROLES)) {
    
    // But only to other admin users
    if (targetUser.userType !== USER_TYPE.ADMIN) {
      return { allowed: false, reason: 'Cannot assign admin roles to non-admin users' };
    }
    
    // Cannot assign Super Admin role unless you are Super Admin
    if (role.type === ADMIN_ROLE_TYPE.SUPER_ADMIN && 
        assigningUser.role?.type !== ADMIN_ROLE_TYPE.SUPER_ADMIN) {
      return { allowed: false, reason: 'Only Super Admin can assign Super Admin role' };
    }
    
    return { allowed: true };
  }

  // Vendor/Client users with CREATE_TEAM permission can assign client roles
  if ((assigningUser.userType === USER_TYPE.VENDOR || 
       assigningUser.userType === USER_TYPE.CLIENT ||
       assigningUser.userType === USER_TYPE.CONTRACTER ||
       assigningUser.userType === USER_TYPE.SPECIALIST) &&
      assigningUser.role?.permissions?.some(p => p.type === CLIENT_PERMISSION_TYPE.CREATE_TEAM)) {
    
    // Can only assign client roles
    if (role.scope !== 'user') {
      return { allowed: false, reason: 'Cannot assign admin roles' };
    }
    
    // Cannot assign Owner role unless you are Owner
    if (role.type === CLIENT_ROLE_TYPE.OWNER && 
        assigningUser.role?.type !== CLIENT_ROLE_TYPE.OWNER) {
      return { allowed: false, reason: 'Only Owner can assign Owner role' };
    }
    
    return { allowed: true };
  }

  return { allowed: false, reason: 'Insufficient permissions to assign roles' };
}

// Create client/vendor role
export function createClientRole({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    name,
    type,
    description,
    permissionIds,
    createdBy,
  }: {
    name: string;
    type: CLIENT_ROLE_TYPE;
    description?: string;
    permissionIds?: number[];
    createdBy: number;
  }) => {
    // Check if creator has permission
    const creator = await entityManager.findOne(User, {
      where: { id: createdBy },
      relations: ['role', 'role.permissions'],
    });

    if (!creator) {
      throw new Error('Creator not found');
    }

    const canCreateRole = creator.role?.permissions?.some(p => 
      p.type === CLIENT_PERMISSION_TYPE.CREATE_TEAM || 
      p.type === ADMIN_PERMISSION_TYPE.MANAGE_ROLES
    );

    if (!canCreateRole) {
      throw new Error('Insufficient permissions to create roles');
    }

    // Check if role already exists
    const existingRole = await entityManager.findOne(Role, { 
      where: { name, scope: 'user' } 
    });
    
    if (existingRole) {
      throw new Error(`Client role with name "${name}" already exists`);
    }

    // Get permissions
    let permissions: Permission[] = [];
    if (permissionIds && permissionIds.length > 0) {
      permissions = await entityManager.find(Permission, {
        where: { id: In(permissionIds), scope: In(['user', 'both']) }
      });
    } else {
      // Use default permissions for the client role type
      const defaultPermissionTypes = CLIENT_ROLE_PERMISSIONS_MAP[type] || [];
      permissions = await entityManager.find(Permission, {
        where: { type: In(defaultPermissionTypes), scope: In(['user', 'both']) }
      });
    }

    // Create role
    const role = await entityManager.save(Role, {
      name,
      type,
      description,
      scope: 'user',
      permissions,
    });

    return {
      role,
      permissionsCount: permissions.length,
    };
  };
}

// Get user's team members (for vendors/clients with team management permissions)
export function getUserTeamMembers({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    page = 1,
    pageSize = 10,
  }: {
    userId: number;
    page?: number;
    pageSize?: number;
  }) => {
    const user = await entityManager.findOne(User, {
      where: { id: userId },
      relations: ['role', 'role.permissions'],
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Check if user can manage team
    const canManageTeam = user.role?.permissions?.some(p => 
      p.type === CLIENT_PERMISSION_TYPE.MANAGE_TEAM_MEMBERS ||
      p.type === CLIENT_PERMISSION_TYPE.CREATE_TEAM
    );

    if (!canManageTeam) {
      throw new Error('Insufficient permissions to view team members');
    }

    const skip = (page - 1) * pageSize;
    
    // Get team members (users invited by this user)
    const [teamMembers, total] = await entityManager.findAndCount(User, {
      where: { invitedByUserId: userId },
      relations: ['role', 'role.permissions'],
      order: { createdAt: 'DESC' },
      skip,
      take: pageSize,
    });

    return {
      data: teamMembers.map(member => ({
        id: member.id,
        firstName: member.firstName,
        lastName: member.lastName,
        email: member.email,
        userType: member.userType,
        status: member.status,
        role: member.role ? {
          id: member.role.id,
          name: member.role.name,
          type: member.role.type,
        } : null,
        createdAt: member.createdAt,
        isVerified: member.isVerified,
      })),
      meta: {
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        totalRecords: total,
      },
    };
  };
}

// Invite team member with role
// export function inviteTeamMember({ entityManager }: { entityManager: EntityManager }) {
//   return async ({
//     invitedBy,
//     email,
//     firstName,
//     lastName,
//     roleId,
//     userType = USER_TYPE.CLIENT,
//   }: {
//     invitedBy: number;
//     email: string;
//     firstName: string;
//     lastName?: string;
//     roleId: number;
//     userType?: USER_TYPE;
//   }) => {
//     // Check if inviter has permission
//     const inviter = await entityManager.findOne(User, {
//       where: { id: invitedBy },
//       relations: ['role', 'role.permissions'],
//     });

//     if (!inviter) {
//       throw new Error('Inviter not found');
//     }

//     const canInviteTeam = inviter.role?.permissions?.some(p => 
//       p.type === CLIENT_PERMISSION_TYPE.INVITE_TEAM_MEMBERS ||
//       p.type === CLIENT_PERMISSION_TYPE.CREATE_TEAM
//     );

//     if (!canInviteTeam) {
//       throw new Error('Insufficient permissions to invite team members');
//     }

//     // Check if user already exists
//     const existingUser = await entityManager.findOne(User, {
//       where: { email }
//     });

//     if (existingUser) {
//       throw new Error('User with this email already exists');
//     }

//     // Get role
//     const role = await entityManager.findOne(Role, {
//       where: { id: roleId, scope: 'user' }
//     });

//     if (!role) {
//       throw new Error('Role not found');
//     }

//     // Generate temporary password
//     const tempPassword = Math.random().toString(36).slice(-8);
//     const hashedPassword = await bcrypt.hash(tempPassword, 10);

//     // Create user
//     const newUser = await entityManager.save(User, {
//       email,
//       firstName,
//       lastName: lastName || '',
//       password: hashedPassword,
//       phoneNumber: `+temp${Date.now()}`, // Temp phone number
//       userType,
//       status: STATUS.UNVERIFIED,
//       isVerified: false,
//       isPasswordChanged: false,
//       invitedByUserId: invitedBy,
//       roleId: roleId,
//     });

//     // TODO: Send invitation email with temp password

//     return {
//       success: true,
//       message: 'Team member invited successfully',
//       user: {
//         id: newUser.id,
//         email: newUser.email,
//         firstName: newUser.firstName,
//         lastName: newUser.lastName,
//         tempPassword, // Return temp password for now
//       },
//     };
//   };
// }
export function inviteTeamMember({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    invitedBy,
    email,
    firstName,
    lastName,
    roleId,
    userType = USER_TYPE.CLIENT,
  }: {
    invitedBy: number;
    email: string;
    firstName: string;
    lastName?: string;
    roleId: number;
    userType?: USER_TYPE;
  }) => {
    // Use the enhanced version internally
    const enhancedInvite = enhancedInviteTeamMember({ entityManager });
    return await enhancedInvite({
      invitedBy,
      email,
      firstName,
      lastName,
      roleId,
      userType,
    });
  };
}

// Get available roles for assignment
export function getAvailableRoles({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    scope,
  }: {
    userId: number;
    scope: 'admin' | 'user';
  }) => {
    const user = await entityManager.findOne(User, {
      where: { id: userId },
      relations: ['role', 'role.permissions'],
    });

    if (!user) {
      throw new Error('User not found');
    }

    let roles: Role[] = [];

    if (scope === 'admin') {
      // Check admin permissions
      const canManageRoles = user.role?.permissions?.some(p => 
        p.type === ADMIN_PERMISSION_TYPE.MANAGE_ROLES ||
        p.type === ADMIN_PERMISSION_TYPE.ASSIGN_ROLES
      );

      if (!canManageRoles) {
        throw new Error('Insufficient permissions to view admin roles');
      }

      roles = await entityManager.find(Role, {
        where: { scope: 'admin' },
        relations: ['permissions'],
        order: { name: 'ASC' },
      });

      // Filter roles based on user's level
      if (user.role?.type !== ADMIN_ROLE_TYPE.SUPER_ADMIN) {
        roles = roles.filter(role => role.type !== ADMIN_ROLE_TYPE.SUPER_ADMIN);
      }
    } else {
      // Check client/vendor permissions
      const canManageTeam = user.role?.permissions?.some(p => 
        p.type === CLIENT_PERMISSION_TYPE.CREATE_TEAM ||
        p.type === CLIENT_PERMISSION_TYPE.ASSIGN_TEAM_ROLES
      );

      if (!canManageTeam) {
        throw new Error('Insufficient permissions to view user roles');
      }

      roles = await entityManager.find(Role, {
        where: { scope: 'user' },
        relations: ['permissions'],
        order: { name: 'ASC' },
      });

      // Filter roles based on user's level
      if (user.role?.type !== CLIENT_ROLE_TYPE.OWNER) {
        roles = roles.filter(role => role.type !== CLIENT_ROLE_TYPE.OWNER);
      }
    }

    return roles.map(role => ({
      id: role.id,
      name: role.name,
      type: role.type,
      description: role.description,
      permissionsCount: role.permissions?.length || 0,
    }));
  };
}

// Check user permission (works for both admin and client permissions)
export function checkUserPermission({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    permissionType,
  }: {
    userId: number;
    permissionType: ADMIN_PERMISSION_TYPE | CLIENT_PERMISSION_TYPE;
  }) => {
    const user = await entityManager.findOne(User, {
      where: { id: userId },
      relations: ['role', 'role.permissions'],
    });

    if (!user || !user.role) {
      return false;
    }

    return user.role.permissions?.some(permission => permission.type === permissionType) || false;
  };
}