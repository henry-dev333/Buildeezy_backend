// domain/user/seedClientPermissions.service.ts
import { EntityManager, In } from 'typeorm';
import { Role, CLIENT_ROLE_TYPE } from '../../database/entity/Role';
import { Permission, CLIENT_PERMISSION_TYPE, ADMIN_PERMISSION_TYPE } from '../../database/entity/Permission';
import { User } from '../../database/entity/User';

// Simple client role permissions mapping
const CLIENT_ROLE_PERMISSIONS_MAP = {
  [CLIENT_ROLE_TYPE.OWNER]: [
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

// Simple seeding function
export function seedClientPermissionsAndRoles({ entityManager }: { entityManager: EntityManager }) {
  return async () => {
    try {
      console.log('🚀 Starting simple client seeding...');

      // Clean up first
      await entityManager.query(`DELETE FROM role_permissions WHERE role_id IN (SELECT id FROM roles WHERE scope = 'user')`);
      await entityManager.query(`DELETE FROM roles WHERE scope = 'user'`);
      
      console.log('✅ Cleaned up existing client roles');

      // Create roles with simple names
      for (const [roleType, permissionTypes] of Object.entries(CLIENT_ROLE_PERMISSIONS_MAP)) {
        try {
          console.log(`Creating role: ${roleType}`);
          
          // Get permissions
          const permissions = await entityManager.find(Permission, {
            where: {
              type: In(permissionTypes),
              scope: In(['user', 'both']),
            }
          });

          // Use simple naming: add "Client" prefix to avoid conflicts
          const roleName = `Client ${roleType}`;
          
          // Create role using raw SQL to avoid conflicts
          await entityManager.query(`
            INSERT INTO roles (name, type, scope, description, created_at, updated_at)
            VALUES (?, ?, 'user', ?, NOW(), NOW())
          `, [roleName, roleType, `${roleType} role for client dashboard`]);
          
          // Get the created role
          const role = await entityManager.findOne(Role, {
            where: { name: roleName, scope: 'user' }
          });

          if (role && permissions.length > 0) {
            // Assign permissions
            role.permissions = permissions;
            await entityManager.save(role);
            console.log(`✅ Created ${roleName} with ${permissions.length} permissions`);
          }

        } catch (error) {
          console.error(`❌ Error creating role ${roleType}:`, error.message);
        }
      }

      console.log('🎉 Simple client seeding completed!');
      return { success: true, message: "Client roles created successfully" };

    } catch (error) {
      console.error('❌ Error during simple seeding:', error);
      throw error;
    }
  };
}

// Get client permissions grouped by category
export function getClientPermissions({ entityManager }: { entityManager: EntityManager }) {
  return async () => {
    const permissions = await entityManager.find(Permission, {
      where: { scope: In(['user', 'both']) },
      order: { category: 'ASC', name: 'ASC' },
    });

    // Group by category
    const groupedPermissions = permissions.reduce((acc, permission) => {
      if (!acc[permission.category]) {
        acc[permission.category] = [];
      }
      acc[permission.category].push({
        id: permission.id,
        name: permission.name,
        type: permission.type,
        description: permission.description,
      });
      return acc;
    }, {} as Record<string, any[]>);

    return groupedPermissions;
  };
}

// Get client roles
export function getClientRoles({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    page = 1,
    pageSize = 10,
  }: {
    page?: number;
    pageSize?: number;
  }) => {
    const skip = (page - 1) * pageSize;
    
    const [roles, total] = await entityManager.findAndCount(Role, {
      where: { scope: 'user' },
      relations: ['permissions', 'users'],
      order: { createdAt: 'DESC' },
      skip,
      take: pageSize,
    });

    return {
      data: roles.map(role => ({
        id: role.id,
        name: role.name,
        type: role.type,
        description: role.description,
        permissionsCount: role.permissions?.length || 0,
        usersCount: role.users?.length || 0,
        createdAt: role.createdAt,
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

// Update client role
export function updateClientRole({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    roleId,
    name,
    description,
    permissionIds,
    updatedBy,
  }: {
    roleId: number;
    name?: string;
    description?: string;
    permissionIds?: number[];
    updatedBy: number;
  }) => {
    const role = await entityManager.findOne(Role, {
      where: { id: roleId, scope: 'user' },
      relations: ['permissions'],
    });

    if (!role) {
      throw new Error('Client role not found');
    }

    // Update basic fields
    if (name) role.name = name;
    if (description !== undefined) role.description = description;

    // Update permissions if provided
    if (permissionIds && permissionIds.length > 0) {
      const permissions = await entityManager.find(Permission, {
        where: {
          id: In(permissionIds),
          scope: In(['user', 'both']),
        }
      });
      
      role.permissions = permissions;
    }

    return await entityManager.save(role);
  };
}

// Delete client role
export function deleteClientRole({ entityManager }: { entityManager: EntityManager }) {
  return async ({ 
    roleId, 
    deletedBy 
  }: { 
    roleId: number;
    deletedBy: number;
  }) => {
    const role = await entityManager.findOne(Role, {
      where: { id: roleId, scope: 'user' },
      relations: ['users'],
    });

    if (!role) {
      throw new Error('Client role not found');
    }

    // Prevent deletion of Owner role
    if (role.type === CLIENT_ROLE_TYPE.OWNER) {
      throw new Error('Cannot delete Owner role');
    }

    // Check if role has users
    if (role.users && role.users.length > 0) {
      throw new Error(`Cannot delete role with ${role.users.length} assigned users`);
    }

    await entityManager.remove(role);
    return { success: true };
  };
}