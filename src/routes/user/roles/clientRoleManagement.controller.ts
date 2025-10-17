// controllers/client/clientRoleManagement.controller.ts
import { EntityManager } from 'typeorm';
import { AppFastifyInstance } from '../../../openapi';
import { 
  seedClientPermissionsAndRoles,
  getClientPermissions,
  getClientRoles,
  updateClientRole,
  deleteClientRole
} from '../../../domain/user/seedClientPermissions.service';
import { CLIENT_ROLE_TYPE } from '../../../database/entity/Role';
import { CLIENT_PERMISSION_TYPE, ADMIN_PERMISSION_TYPE } from '../../../database/entity/Permission';
import { AuthorizeHooks } from '../../authorizeRequestHook';
import { Role } from "../../../database/entity/Role";
import { User } from "../../../database/entity/User";

export function registerClientRoleManagementController(app: AppFastifyInstance) {
  return ({ 
    entityManager, 
    authorizeHooks 
  }: { 
    entityManager: EntityManager;
    authorizeHooks: AuthorizeHooks;
  }) => {
    
    // Seed Client Permissions and Roles - No auth required for initial setup
    app.route({
      method: 'POST',
      url: '/client/seed-permissions-roles',
      schema: seedClientPermissionsSchema(),
      handler: async (req, reply) => {
        try {
          const seedService = seedClientPermissionsAndRoles({ entityManager });
          const result = await seedService();

          return reply.status(200).send(result);
        } catch (err: any) {
          console.error('Error seeding client permissions and roles:', err);
          return reply.status(500).send({ 
            error: 'Failed to seed client permissions and roles',
            message: err.message 
          });
        }
      },
    });

    // Get Client Permissions - Requires basic auth
    app.route({
      method: 'GET',
      url: '/client/permissions',
      preHandler: [authorizeHooks.authorizeHook],
      schema: getClientPermissionsSchema(),
      handler: async (req, reply) => {
        try {
          const getPermissionsService = getClientPermissions({ entityManager });
          const result = await getPermissionsService();

          return reply.status(200).send({
            data: result
          });
        } catch (err: any) {
          console.error('Error fetching client permissions:', err);
          return reply.status(500).send({ error: 'Internal Server Error' });
        }
      },
    });

    // Get Client Roles - Requires team management or admin permissions
    app.route({
      method: 'GET',
      url: '/client/roles',
      preHandler: [authorizeHooks.authorizeHook],
      schema: getClientRolesSchema(),
      handler: async (req, reply) => {
        try {
          const { page, pageSize } = req.query as any;
          const userId = req.authorizedUserId;
          const userPermissions = req.authorizedUserPermissions;

          // Check if user can view roles
          const canViewRoles = userPermissions.includes(CLIENT_PERMISSION_TYPE.CREATE_TEAM) ||
                              userPermissions.includes(CLIENT_PERMISSION_TYPE.MANAGE_TEAM_MEMBERS) ||
                              userPermissions.includes(ADMIN_PERMISSION_TYPE.MANAGE_ROLES);

          if (!canViewRoles) {
            return reply.status(403).send({
              error: 'Insufficient permissions to view client roles'
            });
          }

          const getRolesService = getClientRoles({ entityManager });
          const result = await getRolesService({ page, pageSize });

          const transformedResult = {
            ...result,
            data: result.data.map(role => ({
              ...role,
              createdAt: role.createdAt instanceof Date ? role.createdAt.toISOString() : role.createdAt,
            })),
          };

          return reply.status(200).send(transformedResult);
        } catch (err: any) {
          console.error('Error fetching client roles:', err);
          return reply.status(500).send({ error: 'Internal Server Error' });
        }
      },
    });

    // Update Client Role - Requires team creation or admin permissions
    app.route({
      method: 'PUT',
      url: '/client/roles/:roleId',
      preHandler: [authorizeHooks.authorizeHook],
      schema: updateClientRoleSchema(),
      handler: async (req, reply) => {
        try {
          const { roleId } = req.params as any;
          const { name, description, permissionIds } = req.body as any;
          const updatedBy = req.authorizedUserId;

          const updateRoleService = updateClientRole({ entityManager });
          const result = await updateRoleService({
            roleId: parseInt(roleId),
            name,
            description,
            permissionIds,
            updatedBy,
          });

          return reply.status(200).send({
            data: {
              id: result.id,
              name: result.name,
              type: result.type,
              description: result.description || '',
              updatedAt: result.updatedAt instanceof Date ? result.updatedAt.toISOString() : result.updatedAt,
            },
            message: 'Client role updated successfully'
          });
        } catch (err: any) {
          console.error('Error updating client role:', err);
          return reply.status(400).send({ 
            error: 'Failed to update client role',
            message: err.message 
          });
        }
      },
    });

    // Delete Client Role - Requires team creation or admin permissions
    app.route({
      method: 'DELETE',
      url: '/client/roles/:roleId',
      preHandler: [authorizeHooks.authorizeHook],
      schema: deleteClientRoleSchema(),
      handler: async (req, reply) => {
        try {
          const { roleId } = req.params as any;
          const deletedBy = req.authorizedUserId;

          const deleteRoleService = deleteClientRole({ entityManager });
          await deleteRoleService({ 
            roleId: parseInt(roleId),
            deletedBy 
          });

          return reply.status(200).send({
            message: 'Client role deleted successfully'
          });
        } catch (err: any) {
          console.error('Error deleting client role:', err);
          return reply.status(400).send({ 
            error: 'Failed to delete client role',
            message: err.message 
          });
        }
      },
    });

    // Get Role Details with Permissions - Requires team management permissions
    app.route({
      method: 'GET',
      url: '/client/roles/:roleId/details',
      preHandler: [authorizeHooks.authorizeHook],
      schema: getRoleDetailsSchema(),
      handler: async (req, reply) => {
        try {
          const { roleId } = req.params as any;
          const userPermissions = req.authorizedUserPermissions;

          // Check permissions
          const canViewRoleDetails = userPermissions.includes(CLIENT_PERMISSION_TYPE.CREATE_TEAM) ||
                                   userPermissions.includes(CLIENT_PERMISSION_TYPE.MANAGE_TEAM_MEMBERS) ||
                                   userPermissions.includes(ADMIN_PERMISSION_TYPE.MANAGE_ROLES);

          if (!canViewRoleDetails) {
            return reply.status(403).send({
              error: 'Insufficient permissions to view role details'
            });
          }

          const role = await entityManager.findOne(Role, {
            where: { id: parseInt(roleId), scope: 'user' },
            relations: ['permissions', 'users'],
          });

          if (!role) {
            return reply.status(404).send({
              error: 'Client role not found'
            });
          }

          return reply.status(200).send({
            data: {
              id: role.id,
              name: role.name,
              type: role.type,
              description: role.description,
              scope: role.scope,
              createdAt: role.createdAt instanceof Date ? role.createdAt.toISOString() : role.createdAt,
              updatedAt: role.updatedAt instanceof Date ? role.updatedAt.toISOString() : role.updatedAt,
              permissions: role.permissions?.map(p => ({
                id: p.id,
                name: p.name,
                type: p.type,
                description: p.description,
                category: p.category,
              })) || [],
              usersCount: role.users?.length || 0,
            }
          });
        } catch (err: any) {
          console.error('Error fetching role details:', err);
          return reply.status(500).send({ error: 'Internal Server Error' });
        }
      },
    });

    // Get Users by Role - Requires team management permissions
    app.route({
      method: 'GET',
      url: '/client/roles/:roleId/users',
      preHandler: [authorizeHooks.authorizeHook],
      schema: getUsersByRoleSchema(),
      handler: async (req, reply) => {
        try {
          const { roleId } = req.params as any;
          const { page = 1, pageSize = 10 } = req.query as any;
          const userPermissions = req.authorizedUserPermissions;

          // Check permissions
          const canViewUsers = userPermissions.includes(CLIENT_PERMISSION_TYPE.MANAGE_TEAM_MEMBERS) ||
                              userPermissions.includes(ADMIN_PERMISSION_TYPE.VIEW_USERS);

          if (!canViewUsers) {
            return reply.status(403).send({
              error: 'Insufficient permissions to view users by role'
            });
          }

          const skip = (page - 1) * pageSize;

          const [users, total] = await entityManager.findAndCount(User, {
            where: { roleId: parseInt(roleId) },
            relations: ['role'],
            order: { createdAt: 'DESC' },
            skip,
            take: pageSize,
          });

          return reply.status(200).send({
            data: users.map(user => ({
              id: user.id,
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.email,
              userType: user.userType,
              status: user.status,
              isVerified: user.isVerified,
              createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : user.createdAt,
            })),
            meta: {
              page,
              pageSize,
              totalPages: Math.ceil(total / pageSize),
              totalRecords: total,
            },
          });
        } catch (err: any) {
          console.error('Error fetching users by role:', err);
          return reply.status(500).send({ error: 'Internal Server Error' });
        }
      },
    });
  };
}

// Schema definitions
function seedClientPermissionsSchema() {
  return {
    summary: 'Seed client permissions and roles (setup endpoint)',
    tags: ['Client Role Management'],
    response: {
      200: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
        },
      },
      500: {
        type: 'object',
        properties: {
          error: { type: 'string' },
          message: { type: 'string' },
        },
      },
    },
  };
}

function getClientPermissionsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Get all client permissions grouped by category',
    tags: ['Client Role Management'],
    response: {
      200: {
        type: 'object',
        properties: {
          data: { type: 'object' },
        },
      },
      500: {
        type: 'object',
        properties: {
          error: { type: 'string' },
        },
      },
    },
  };
}

function getClientRolesSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Get all client roles with pagination',
    tags: ['Client Role Management'],
    querystring: {
      type: 'object',
      properties: {
        page: { type: 'integer', default: 1, minimum: 1 },
        pageSize: { type: 'integer', default: 10, minimum: 1, maximum: 100 },
      },
    },
    response: {
      200: {
        type: 'object',
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                name: { type: 'string' },
                type: { type: 'string' },
                description: { type: 'string' },
                permissionsCount: { type: 'number' },
                usersCount: { type: 'number' },
                createdAt: { type: 'string' },
              },
            },
          },
          meta: {
            type: 'object',
            properties: {
              page: { type: 'number' },
              pageSize: { type: 'number' },
              totalPages: { type: 'number' },
              totalRecords: { type: 'number' },
            },
          },
        },
      },
    },
  };
}

function updateClientRoleSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Update a client role',
    tags: ['Client Role Management'],
    params: {
      type: 'object',
      properties: {
        roleId: { type: 'string', pattern: '^[0-9]+$' },
      },
      required: ['roleId'],
    },
    body: {
      type: 'object',
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 100 },
        description: { type: 'string', maxLength: 500 },
        permissionIds: {
          type: 'array',
          items: { type: 'integer' },
        },
      },
    },
    response: {
      200: {
        type: 'object',
        properties: {
          data: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              name: { type: 'string' },
              type: { type: 'string' },
              description: { type: 'string' },
              updatedAt: { type: 'string' },
            },
          },
          message: { type: 'string' },
        },
      },
    },
  };
}

function deleteClientRoleSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Delete a client role',
    tags: ['Client Role Management'],
    params: {
      type: 'object',
      properties: {
        roleId: { type: 'string', pattern: '^[0-9]+$' },
      },
      required: ['roleId'],
    },
    response: {
      200: {
        type: 'object',
        properties: {
          message: { type: 'string' },
        },
      },
    },
  };
}

function getRoleDetailsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Get role details with permissions',
    tags: ['Client Role Management'],
    params: {
      type: 'object',
      properties: {
        roleId: { type: 'string', pattern: '^[0-9]+$' },
      },
      required: ['roleId'],
    },
    response: {
      200: {
        type: 'object',
        properties: {
          data: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              name: { type: 'string' },
              type: { type: 'string' },
              description: { type: 'string' },
              scope: { type: 'string' },
              createdAt: { type: 'string' },
              updatedAt: { type: 'string' },
              permissions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    name: { type: 'string' },
                    type: { type: 'string' },
                    description: { type: 'string' },
                    category: { type: 'string' },
                  },
                },
              },
              usersCount: { type: 'number' },
            },
          },
        },
      },
    },
  };
}

function getUsersByRoleSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: 'Get users assigned to a specific role',
    tags: ['Client Role Management'],
    params: {
      type: 'object',
      properties: {
        roleId: { type: 'string', pattern: '^[0-9]+$' },
      },
      required: ['roleId'],
    },
    querystring: {
      type: 'object',
      properties: {
        page: { type: 'integer', default: 1, minimum: 1 },
        pageSize: { type: 'integer', default: 10, minimum: 1, maximum: 100 },
      },
    },
    response: {
      200: {
        type: 'object',
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                email: { type: 'string' },
                userType: { type: 'string' },
                status: { type: 'number' },
                isVerified: { type: 'boolean' },
                createdAt: { type: 'string' },
              },
            },
          },
          meta: {
            type: 'object',
            properties: {
              page: { type: 'number' },
              pageSize: { type: 'number' },
              totalPages: { type: 'number' },
              totalRecords: { type: 'number' },
            },
          },
        },
      },
    },
  };
}

export default registerClientRoleManagementController;