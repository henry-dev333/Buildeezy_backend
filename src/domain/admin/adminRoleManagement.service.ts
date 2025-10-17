// domain/admin/adminRoleManagement.service.ts
import { EntityManager ,In} from 'typeorm';
import { Role, ADMIN_ROLE_TYPE } from '../../database/entity/Role';
import { Permission, ADMIN_PERMISSION_TYPE } from '../../database/entity/Permission';
import { User, USER_TYPE, STATUS } from '../../database/entity/User';
import * as bcrypt from 'bcrypt';

// Admin role permissions mapping based on your requirements
const ADMIN_ROLE_PERMISSIONS_MAP = {
  [ADMIN_ROLE_TYPE.SUPER_ADMIN]: [
    // Full access to everything
    ADMIN_PERMISSION_TYPE.VIEW_DASHBOARD,
    ADMIN_PERMISSION_TYPE.VIEW_REVENUE,
    ADMIN_PERMISSION_TYPE.MANAGE_REVENUE,
    ADMIN_PERMISSION_TYPE.VIEW_USERS,
    ADMIN_PERMISSION_TYPE.MANAGE_USERS,
    ADMIN_PERMISSION_TYPE.CREATE_ADMIN_USERS,
    ADMIN_PERMISSION_TYPE.CREATE_MANAGER_USERS,
    ADMIN_PERMISSION_TYPE.VIEW_MARKETING,
    ADMIN_PERMISSION_TYPE.MANAGE_MARKETING,
    ADMIN_PERMISSION_TYPE.CREATE_POSTS,
    // Ads permissions
    ADMIN_PERMISSION_TYPE.VIEW_ADS,
    ADMIN_PERMISSION_TYPE.MANAGE_ADS,
    ADMIN_PERMISSION_TYPE.APPROVE_ADS,
    ADMIN_PERMISSION_TYPE.REJECT_ADS,
    ADMIN_PERMISSION_TYPE.FLAG_ADS,
    ADMIN_PERMISSION_TYPE.BULK_APPROVE_ADS,
    // Other permissions
    ADMIN_PERMISSION_TYPE.VIEW_SETTINGS,
    ADMIN_PERMISSION_TYPE.MANAGE_CATEGORIES,
    ADMIN_PERMISSION_TYPE.MANAGE_ROLES,
    ADMIN_PERMISSION_TYPE.VIEW_CATALOGUE,
    ADMIN_PERMISSION_TYPE.MANAGE_CATALOGUE,
    ADMIN_PERMISSION_TYPE.VIEW_USER_MANAGEMENT,
    ADMIN_PERMISSION_TYPE.MANAGE_USER_MANAGEMENT,
  ],
  [ADMIN_ROLE_TYPE.MANAGER]: [
    // No access to Dashboard, Users, Revenue
    // Can access everything else but can't create managers/super admins
    ADMIN_PERMISSION_TYPE.VIEW_MARKETING,
    ADMIN_PERMISSION_TYPE.MANAGE_MARKETING,
    ADMIN_PERMISSION_TYPE.CREATE_POSTS,
    // Ads permissions
    ADMIN_PERMISSION_TYPE.VIEW_ADS,
    ADMIN_PERMISSION_TYPE.MANAGE_ADS,
    ADMIN_PERMISSION_TYPE.APPROVE_ADS,
    ADMIN_PERMISSION_TYPE.REJECT_ADS,
    ADMIN_PERMISSION_TYPE.FLAG_ADS,
    ADMIN_PERMISSION_TYPE.BULK_APPROVE_ADS,
    // Other permissions
    ADMIN_PERMISSION_TYPE.VIEW_SETTINGS,
    ADMIN_PERMISSION_TYPE.MANAGE_CATEGORIES,
    ADMIN_PERMISSION_TYPE.VIEW_CATALOGUE,
    ADMIN_PERMISSION_TYPE.MANAGE_CATALOGUE,
    ADMIN_PERMISSION_TYPE.VIEW_USER_MANAGEMENT,
    ADMIN_PERMISSION_TYPE.MANAGE_USER_MANAGEMENT,
    // Note: No CREATE_MANAGER_USERS or CREATE_ADMIN_USERS
  ],
  [ADMIN_ROLE_TYPE.ADMIN]: [
    // Access to User Management, Marketing, Settings (categories only)
    ADMIN_PERMISSION_TYPE.VIEW_USER_MANAGEMENT,
    ADMIN_PERMISSION_TYPE.MANAGE_USER_MANAGEMENT,
    ADMIN_PERMISSION_TYPE.VIEW_MARKETING,
    ADMIN_PERMISSION_TYPE.MANAGE_MARKETING,
    ADMIN_PERMISSION_TYPE.CREATE_POSTS,
    // Limited ads permissions (can view and manage but not approve)
    ADMIN_PERMISSION_TYPE.VIEW_ADS,
    ADMIN_PERMISSION_TYPE.FLAG_ADS,
    // Settings
    ADMIN_PERMISSION_TYPE.VIEW_SETTINGS,
    ADMIN_PERMISSION_TYPE.MANAGE_CATEGORIES,
  ],
  [ADMIN_ROLE_TYPE.MARKETING]: [
    // Marketing access only
    ADMIN_PERMISSION_TYPE.VIEW_MARKETING,
    ADMIN_PERMISSION_TYPE.MANAGE_MARKETING,
    ADMIN_PERMISSION_TYPE.CREATE_POSTS,
    // Basic ads permissions
    ADMIN_PERMISSION_TYPE.VIEW_ADS,
    ADMIN_PERMISSION_TYPE.MANAGE_ADS,
  ],
};

// Default admin user accounts
const DEFAULT_ADMIN_USERS = [
  {
    email: "privacy@buildeezy.com",
    password: "Buildeezy19!",
    firstName: "Super",
    lastName: "Admin",
    roleType: ADMIN_ROLE_TYPE.SUPER_ADMIN,
  },
  {
    email: "Admin@buildeezy.com", 
    password: "Buildeezy01!",
    firstName: "Admin",
    lastName: "User",
    roleType: ADMIN_ROLE_TYPE.ADMIN,
  },
  {
    email: "marketing@Buildeezy.com",
    password: "Buildeezy02!",
    firstName: "Marketing",
    lastName: "User", 
    roleType: ADMIN_ROLE_TYPE.MARKETING,
  },
  {
    email: "Manager@buildeezy.com",
    password: "Buildeezy03!",
    firstName: "Manager",
    lastName: "User",
    roleType: ADMIN_ROLE_TYPE.MANAGER,
  },
];

export function createAdminRole({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    name,
    type,
    description,
    permissionIds,
    createUserAccount = false,
    userEmail,
    userPassword,
  }: {
    name: string;
    type: ADMIN_ROLE_TYPE;
    description?: string;
    permissionIds?: number[];
    createUserAccount?: boolean;
    userEmail?: string;
    userPassword?: string;
  }) => {
    // Check if role already exists
    const existingRole = await entityManager.findOne(Role, { 
      where: { name, scope: 'admin' } 
    });
    
    if (existingRole) {
      throw new Error(`Admin role with name "${name}" already exists`);
    }

    // Get permissions
    let permissions: Permission[] = [];
    if (permissionIds && permissionIds.length > 0) {
      permissions = await entityManager.find(Permission, {
        where: permissionIds.map(id => ({ id, scope: 'admin' }))
      });
    } else {
      // Use default permissions for the admin role type
      const defaultPermissionTypes = ADMIN_ROLE_PERMISSIONS_MAP[type] || [];
      permissions = await entityManager.find(Permission, {
        where: defaultPermissionTypes.map(type => ({ type, scope: 'admin' }))
      });
    }

    // Create role
    const role = await entityManager.save(Role, {
      name,
      type,
      description,
      scope: 'admin',
      permissions,
    });

    // Create user account if requested
    let user: User | null = null;
    if (createUserAccount && userEmail && userPassword) {
      const hashedPassword = await bcrypt.hash(userPassword, 10);
      
      user = await entityManager.save(User, {
        email: userEmail,
        password: hashedPassword,
        firstName: name,
        lastName: "User",
        phoneNumber: `+1000000${role.id}`, // Generate dummy phone
        userType: USER_TYPE.ADMIN, // All admin panel users are ADMIN type
        status: STATUS.VERIFIED,
        isVerified: true,
        roleId: role.id,
      });
    }

    return {
      role,
      user,
      permissionsCount: permissions.length,
    };
  };
}

export function getAdminRoles({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    page = 1,
    pageSize = 10,
  }: {
    page?: number;
    pageSize?: number;
  }) => {
    const skip = (page - 1) * pageSize;
    
    const [roles, total] = await entityManager.findAndCount(Role, {
      where: { scope: 'admin' }, // Only admin roles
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
        permissions: role.permissions?.map(permission => ({
          id: permission.id,
          name: permission.name,
          type: permission.type,
          description: permission.description,
        })) || [],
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

export function updateAdminRole({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    roleId,
    name,
    type, // ADD THIS
    description,
    permissionIds,
  }: {
    roleId: number;
    name?: string;
    type?: ADMIN_ROLE_TYPE; // ADD THIS
    description?: string;
    permissionIds?: number[];
  }) => {
    const role = await entityManager.findOne(Role, {
      where: { id: roleId, scope: 'admin' },
      relations: ['permissions'],
    });

    if (!role) {
      throw new Error('Admin role not found');
    }

    // Update basic fields
    if (name) role.name = name;
    if (type) role.type = type; // ADD THIS LINE
    if (description !== undefined) role.description = description;

    // Update permissions if provided
    if (permissionIds && permissionIds.length > 0) {
      const permissions = await entityManager.find(Permission, {
        where: {
          id: In(permissionIds),
          scope: 'admin' as const,
        }
      });
      
      if (permissions.length !== permissionIds.length) {
        const foundIds = permissions.map(p => p.id);
        const missingIds = permissionIds.filter(id => !foundIds.includes(id));
        throw new Error(`Admin permissions not found: ${missingIds.join(', ')}`);
      }
      
      role.permissions = permissions;
    }

    return await entityManager.save(role);
  };
}

export function deleteAdminRole({ entityManager }: { entityManager: EntityManager }) {
  return async ({ roleId }: { roleId: number }) => {
    const role = await entityManager.findOne(Role, {
      where: { id: roleId, scope: 'admin' },
      relations: ['users'],
    });

    if (!role) {
      throw new Error('Admin role not found');
    }

    // Prevent deletion of Super Admin role
    if (role.type === ADMIN_ROLE_TYPE.SUPER_ADMIN) {
      throw new Error('Cannot delete Super Admin role');
    }

    // Check if role has users
    if (role.users && role.users.length > 0) {
      throw new Error(`Cannot delete role with ${role.users.length} assigned users`);
    }

    await entityManager.remove(role);
    return { success: true };
  };
}

export function getAdminPermissions({ entityManager }: { entityManager: EntityManager }) {
  return async () => {
    const permissions = await entityManager.find(Permission, {
      where: { scope: 'admin' },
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

export function checkAdminUserPermission({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    permissionType,
  }: {
    userId: number;
    permissionType: ADMIN_PERMISSION_TYPE;
  }) => {
    const user = await entityManager.findOne(User, {
      where: { id: userId },
      relations: ['role', 'role.permissions'],
    });

    if (!user || !user.role || user.role.scope !== 'admin') {
      return false;
    }

    return user.role.permissions.some(permission => permission.type === permissionType);
  };
}


export function seedAdminRolesAndPermissions({ entityManager }: { entityManager: EntityManager }) {
  return async () => {
    try {
      console.log('Starting admin roles and permissions seeding...');

      // Create admin permissions first
      const adminPermissionData = [
        { name: "View Dashboard", type: ADMIN_PERMISSION_TYPE.VIEW_DASHBOARD, category: "dashboard", scope: "admin" as const },
        { name: "View Revenue", type: ADMIN_PERMISSION_TYPE.VIEW_REVENUE, category: "revenue", scope: "admin" as const },
        { name: "Manage Revenue", type: ADMIN_PERMISSION_TYPE.MANAGE_REVENUE, category: "revenue", scope: "admin" as const },
        { name: "View Users", type: ADMIN_PERMISSION_TYPE.VIEW_USERS, category: "users", scope: "admin" as const },
        { name: "Manage Users", type: ADMIN_PERMISSION_TYPE.MANAGE_USERS, category: "users", scope: "admin" as const },
        { name: "Create Admin Users", type: ADMIN_PERMISSION_TYPE.CREATE_ADMIN_USERS, category: "users", scope: "admin" as const },
        { name: "Create Manager Users", type: ADMIN_PERMISSION_TYPE.CREATE_MANAGER_USERS, category: "users", scope: "admin" as const },
        { name: "View Marketing", type: ADMIN_PERMISSION_TYPE.VIEW_MARKETING, category: "marketing", scope: "admin" as const },
        { name: "Manage Marketing", type: ADMIN_PERMISSION_TYPE.MANAGE_MARKETING, category: "marketing", scope: "admin" as const },
        { name: "Create Posts", type: ADMIN_PERMISSION_TYPE.CREATE_POSTS, category: "marketing", scope: "admin" as const },
        
        // NEW: Ads permissions
        { name: "View Ads", type: ADMIN_PERMISSION_TYPE.VIEW_ADS, category: "ads", scope: "admin" as const },
        { name: "Manage Ads", type: ADMIN_PERMISSION_TYPE.MANAGE_ADS, category: "ads", scope: "admin" as const },
        { name: "Approve Ads", type: ADMIN_PERMISSION_TYPE.APPROVE_ADS, category: "ads", scope: "admin" as const },
        { name: "Reject Ads", type: ADMIN_PERMISSION_TYPE.REJECT_ADS, category: "ads", scope: "admin" as const },
        { name: "Flag Ads", type: ADMIN_PERMISSION_TYPE.FLAG_ADS, category: "ads", scope: "admin" as const },
        { name: "Bulk Approve Ads", type: ADMIN_PERMISSION_TYPE.BULK_APPROVE_ADS, category: "ads", scope: "admin" as const },
        
        // Other permissions
        { name: "View Settings", type: ADMIN_PERMISSION_TYPE.VIEW_SETTINGS, category: "settings", scope: "admin" as const },
        { name: "Manage Categories", type: ADMIN_PERMISSION_TYPE.MANAGE_CATEGORIES, category: "settings", scope: "admin" as const },
        { name: "Manage Roles", type: ADMIN_PERMISSION_TYPE.MANAGE_ROLES, category: "settings", scope: "admin" as const },
        { name: "View Catalogue", type: ADMIN_PERMISSION_TYPE.VIEW_CATALOGUE, category: "catalogue", scope: "admin" as const },
        { name: "Manage Catalogue", type: ADMIN_PERMISSION_TYPE.MANAGE_CATALOGUE, category: "catalogue", scope: "admin" as const },
        { name: "View User Management", type: ADMIN_PERMISSION_TYPE.VIEW_USER_MANAGEMENT, category: "user_management", scope: "admin" as const },
        { name: "Manage User Management", type: ADMIN_PERMISSION_TYPE.MANAGE_USER_MANAGEMENT, category: "user_management", scope: "admin" as const },
      ];

      console.log(`Creating/updating ${adminPermissionData.length} permissions...`);

      // Create permissions (only new ones will be created)
      for (const permData of adminPermissionData) {
        const existingPerm = await entityManager.findOne(Permission, {
          where: { type: permData.type, scope: 'admin' as const }
        });
        
        if (!existingPerm) {
          console.log(`Creating new permission: ${permData.name}`);
          await entityManager.save(Permission, permData);
        } else {
          console.log(`Permission exists: ${permData.name}`);
        }
      }

      console.log('Processing roles and updating permissions...');

      // UPDATE OR CREATE admin roles with permissions
      for (const [roleType, permissionTypes] of Object.entries(ADMIN_ROLE_PERMISSIONS_MAP)) {
        console.log(`Processing role: ${roleType}`);
        
        const existingRole = await entityManager.findOne(Role, {
          where: { type: roleType as ADMIN_ROLE_TYPE, scope: 'admin' as const },
          relations: ['permissions'] // IMPORTANT: Load existing permissions
        });

        // Get all permissions that should be assigned to this role
        const targetPermissions = await entityManager.find(Permission, {
          where: {
            type: In(permissionTypes),
            scope: 'admin' as const,
          }
        });

        console.log(`Role ${roleType} should have ${targetPermissions.length} permissions`);

        if (existingRole) {
          // UPDATE existing role with new permissions
          console.log(`Updating existing role: ${roleType}`);
          console.log(`Current permissions: ${existingRole.permissions.length}`);
          
          // Check if permissions need updating
          const currentPermissionTypes = existingRole.permissions.map(p => p.type).sort();
          const targetPermissionTypes = permissionTypes.sort();
          
          const permissionsMatch = currentPermissionTypes.length === targetPermissionTypes.length &&
                                 currentPermissionTypes.every((type, index) => type === targetPermissionTypes[index]);

          if (!permissionsMatch) {
            console.log(`Updating permissions for role: ${roleType}`);
            console.log(`Old permissions: [${currentPermissionTypes.join(', ')}]`);
            console.log(`New permissions: [${targetPermissionTypes.join(', ')}]`);
            
            // Update the role's permissions
            existingRole.permissions = targetPermissions;
            await entityManager.save(existingRole);
            console.log(`✅ Updated role ${roleType} with ${targetPermissions.length} permissions`);
          } else {
            console.log(`✅ Role ${roleType} already has correct permissions`);
          }
        } else {
          // CREATE new role
          console.log(`Creating new role: ${roleType}`);
          
          const newRole = await entityManager.save(Role, {
            name: roleType,
            type: roleType as ADMIN_ROLE_TYPE,
            scope: 'admin' as const,
            description: `Default ${roleType} role`,
            permissions: targetPermissions,
          });
          
          console.log(`✅ Created new role ${roleType} with ${targetPermissions.length} permissions`);
        }
      }

      console.log('Creating default admin users...');

      // Create default admin users (only if they don't exist)
      for (const userData of DEFAULT_ADMIN_USERS) {
        const existingUser = await entityManager.findOne(User, {
          where: { email: userData.email }
        });

        if (!existingUser) {
          console.log(`Creating admin user: ${userData.email}`);
          
          const role = await entityManager.findOne(Role, {
            where: { type: userData.roleType, scope: 'admin' as const }
          });

          if (role) {
            const hashedPassword = await bcrypt.hash(userData.password, 10);
            
            await entityManager.save(User, {
              email: userData.email,
              password: hashedPassword,
              firstName: userData.firstName,
              lastName: userData.lastName,
              phoneNumber: `+100000${role.id}${Math.floor(Math.random() * 100)}`,
              userType: USER_TYPE.ADMIN,
              status: STATUS.VERIFIED,
              isVerified: true,
              roleId: role.id,
            });
            
            console.log(`✅ Created user: ${userData.email}`);
          } else {
            console.error(`❌ Role not found for user ${userData.email}: ${userData.roleType}`);
          }
        } else {
          console.log(`User already exists: ${userData.email}`);
        }
      }

      console.log('🎉 Admin roles and permissions seeding completed successfully!');
      return { success: true, message: "Admin roles and permissions seeded and updated successfully" };

    } catch (error) {
      console.error('❌ Error during seeding:', error);
      throw error;
    }
  };
}