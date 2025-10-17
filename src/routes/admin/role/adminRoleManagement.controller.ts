// controllers/admin/adminRoleManagement.controller.ts
import { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import {
  createAdminRole,
  getAdminRoles,
  updateAdminRole,
  deleteAdminRole,
  getAdminPermissions,
  seedAdminRolesAndPermissions,
  checkAdminUserPermission,
} from "../../../domain/admin/adminRoleManagement.service";
import { ADMIN_ROLE_TYPE } from "../../../database/entity/Role";
import { ADMIN_PERMISSION_TYPE } from "../../../database/entity/Permission";
import { AuthorizeHooks } from "../../authorizeRequestHook"; // Import your auth hooks

export function registerAdminRoleManagementController(app: AppFastifyInstance) {
  return ({
    entityManager,
    authorizeHooks,
  }: {
    entityManager: EntityManager;
    authorizeHooks: AuthorizeHooks;
  }) => {
    // Create Admin Role - Requires MANAGE_ROLES permission
    app.route({
      method: "POST",
      url: "/admin/roles",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([
          ADMIN_PERMISSION_TYPE.MANAGE_ROLES,
        ]),
      ],
      schema: createAdminRoleSchema(),
      handler: async (req, reply) => {
        try {
          const {
            name,
            type,
            description,
            permissionIds,
            createUserAccount,
            userEmail,
            userPassword,
          } = req.body as any;

          const createRoleService = createAdminRole({ entityManager });
          const result = await createRoleService({
            name,
            type,
            description,
            permissionIds,
            createUserAccount,
            userEmail,
            userPassword,
          });

          return reply.status(201).send({
            data: {
              id: result.role.id,
              name: result.role.name,
              type: result.role.type,
              description: result.role.description || "",
              permissionsCount: result.permissionsCount,
              userCreated: !!result.user,
              createdAt:
                result.role.createdAt instanceof Date
                  ? result.role.createdAt.toISOString()
                  : result.role.createdAt,
            },
            message: "Admin role created successfully",
          });
        } catch (err: any) {
          console.error("Error creating admin role:", err);
          return reply.status(400).send({
            error: "Failed to create admin role",
            message: err.message,
          });
        }
      },
    });

    // Get All Admin Roles - Requires VIEW_SETTINGS permission
    app.route({
      method: "GET",
      url: "/admin/roles",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([
          ADMIN_PERMISSION_TYPE.VIEW_SETTINGS,
        ]),
      ],
      schema: getAdminRolesSchema(),
      handler: async (req, reply) => {
        try {
          const { page, pageSize } = req.query as any;

          const getRolesService = getAdminRoles({ entityManager });
          const result = await getRolesService({ page, pageSize });

          const transformedResult = {
            ...result,
            data: result.data.map((role) => ({
              ...role,
              createdAt:
                role.createdAt instanceof Date
                  ? role.createdAt.toISOString()
                  : role.createdAt,
            })),
          };

          return reply.status(200).send(transformedResult);
        } catch (err: any) {
          console.error("Error fetching admin roles:", err);
          return reply.status(500).send({ error: "Internal Server Error" });
        }
      },
    });

    // Update Admin Role - Requires MANAGE_ROLES permission

    app.route({
      method: "PUT",
      url: "/admin/roles/:roleId",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([
          ADMIN_PERMISSION_TYPE.MANAGE_ROLES,
        ]),
      ],
      schema: updateAdminRoleSchema(),
      handler: async (req, reply) => {
        try {
          const { roleId } = req.params as any;
          const { name, type, description, permissionIds } = req.body as any; // ADD type here

          const updateRoleService = updateAdminRole({ entityManager });
          const result = await updateRoleService({
            roleId: parseInt(roleId),
            name,
            type, // ADD THIS
            description,
            permissionIds,
          });

          return reply.status(200).send({
            data: {
              id: result.id,
              name: result.name,
              type: result.type,
              description: result.description || "",
              updatedAt:
                result.updatedAt instanceof Date
                  ? result.updatedAt.toISOString()
                  : result.updatedAt,
            },
            message: "Admin role updated successfully",
          });
        } catch (err: any) {
          console.error("Error updating admin role:", err);
          return reply.status(400).send({
            error: "Failed to update admin role",
            message: err.message,
          });
        }
      },
    });

    // Delete Admin Role - Requires MANAGE_ROLES permission
    app.route({
      method: "DELETE",
      url: "/admin/roles/:roleId",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([
          ADMIN_PERMISSION_TYPE.MANAGE_ROLES,
        ]),
      ],
      schema: deleteAdminRoleSchema(),
      handler: async (req, reply) => {
        try {
          const { roleId } = req.params as any;

          const deleteRoleService = deleteAdminRole({ entityManager });
          await deleteRoleService({ roleId: parseInt(roleId) });

          return reply.status(200).send({
            message: "Admin role deleted successfully",
          });
        } catch (err: any) {
          console.error("Error deleting admin role:", err);
          return reply.status(400).send({
            error: "Failed to delete admin role",
            message: err.message,
          });
        }
      },
    });

    // Get All Admin Permissions - Requires VIEW_SETTINGS permission
    app.route({
      method: "GET",
      url: "/admin/permissions",
      preHandler: [
        authorizeHooks.authorizeAdminHook,
        authorizeHooks.requireAdminPermissionsHook([
          ADMIN_PERMISSION_TYPE.VIEW_SETTINGS,
        ]),
      ],
      schema: getAdminPermissionsSchema(),
      handler: async (req, reply) => {
        try {
          const getPermissionsService = getAdminPermissions({ entityManager });
          const result = await getPermissionsService();

          return reply.status(200).send({
            data: result,
          });
        } catch (err: any) {
          console.error("Error fetching admin permissions:", err);
          return reply.status(500).send({ error: "Internal Server Error" });
        }
      },
    });

    // Check Admin User Permission - Basic admin access required
    app.route({
      method: "POST",
      url: "/admin/check-permission",
      preHandler: [authorizeHooks.authorizeAdminHook], // Only basic admin access needed
      schema: checkAdminPermissionSchema(),
      handler: async (req, reply) => {
        try {
          const { userId, permissionType } = req.body as any;

          const checkPermissionService = checkAdminUserPermission({
            entityManager,
          });
          const hasPermission = await checkPermissionService({
            userId,
            permissionType,
          });

          return reply.status(200).send({
            data: {
              hasPermission,
              userId,
              permissionType,
            },
          });
        } catch (err: any) {
          console.error("Error checking admin permission:", err);
          return reply.status(500).send({ error: "Internal Server Error" });
        }
      },
    });

    // SPECIAL: Seed endpoint - No auth required for initial setup
    // NOTE: You may want to add special protection for this in production
    app.route({
      method: "POST",
      url: "/admin/seed-admin-roles",
      // NO preHandler - allows initial seeding when no admin users exist yet
      schema: seedAdminRolesSchema(),
      handler: async (req, reply) => {
        try {
          const seedService = seedAdminRolesAndPermissions({ entityManager });
          const result = await seedService();

          return reply.status(200).send(result);
        } catch (err: any) {
          console.error("Error seeding admin roles:", err);
          return reply.status(500).send({
            error: "Failed to seed admin roles",
            message: err.message,
          });
        }
      },
    });

    // ALTERNATIVE: Seed endpoint with basic auth (uncomment if you prefer)
    /*
    app.route({
      method: 'POST',
      url: '/admin/seed-admin-roles-protected',
      preHandler: [authorizeHooks.authorizeAdminHook],
      schema: seedAdminRolesSchema(),
      handler: async (req, reply) => {
        try {
          const seedService = seedAdminRolesAndPermissions({ entityManager });
          const result = await seedService();

          return reply.status(200).send(result);
        } catch (err: any) {
          console.error('Error seeding admin roles:', err);
          return reply.status(500).send({ 
            error: 'Failed to seed admin roles',
            message: err.message 
          });
        }
      },
    });
    */
  };
}

// Schema definitions remain the same...
function createAdminRoleSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Create a new admin role",
    tags: ["Admin Role Management"],
    body: {
      type: "object",
      properties: {
        name: {
          type: "string",
          minLength: 1,
          maxLength: 100,
          description: "Admin role name",
        },
        type: {
          type: "string",
          enum: Object.values(ADMIN_ROLE_TYPE),
          description: "Admin role type",
        },
        description: {
          type: "string",
          maxLength: 500,
          description: "Admin role description",
        },
        permissionIds: {
          type: "array",
          items: { type: "integer" },
          description: "Array of admin permission IDs",
        },
        createUserAccount: {
          type: "boolean",
          default: false,
          description: "Whether to create a user account for this role",
        },
        userEmail: {
          type: "string",
          format: "email",
          description:
            "Email for the user account (if createUserAccount is true)",
        },
        userPassword: {
          type: "string",
          minLength: 6,
          description:
            "Password for the user account (if createUserAccount is true)",
        },
      },
      required: ["name", "type"],
    },
    response: {
      201: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              id: { type: "number" },
              name: { type: "string" },
              type: { type: "string" },
              description: { type: "string" },
              permissionsCount: { type: "number" },
              userCreated: { type: "boolean" },
              createdAt: { type: "string" },
            },
          },
          message: { type: "string" },
        },
      },
      400: {
        type: "object",
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
      },
    },
  };
}

function getAdminRolesSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Get all admin roles with pagination",
    tags: ["Admin Role Management"],
    querystring: {
      type: "object",
      properties: {
        page: { type: "integer", default: 1, minimum: 1 },
        pageSize: { type: "integer", default: 10, minimum: 1, maximum: 100 },
      },
    },
    response: {
      200: {
        type: "object",
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "number" },
                name: { type: "string" },
                type: { type: "string" },
                description: { type: "string" },
                permissions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "number" },
                      name: { type: "string" },
                      type: { type: "string" },
                      description: { type: "string" },
                    },
                  },
                },
                permissionsCount: { type: "number" },
                usersCount: { type: "number" },
                createdAt: { type: "string" },
              },
            },
          },
          meta: {
            type: "object",
            properties: {
              page: { type: "number" },
              pageSize: { type: "number" },
              totalPages: { type: "number" },
              totalRecords: { type: "number" },
            },
          },
        },
      },
      500: {
        type: "object",
        properties: {
          error: { type: "string" },
        },
      },
    },
  };
}
function updateAdminRoleSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Update an admin role",
    tags: ["Admin Role Management"],
    params: {
      type: "object",
      properties: {
        roleId: { type: "string", pattern: "^[0-9]+$" },
      },
      required: ["roleId"],
    },
    body: {
      type: "object",
      properties: {
        name: { type: "string", minLength: 1, maxLength: 100 },
        description: { type: "string", maxLength: 500 },
        permissionIds: {
          type: "array",
          items: { type: "integer" },
        },
      },
    },
    response: {
      200: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              id: { type: "number" },
              name: { type: "string" },
              type: { type: "string" },
              description: { type: "string" },
              updatedAt: { type: "string" },
            },
          },
          message: { type: "string" },
        },
      },
      400: {
        type: "object",
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
      },
    },
  };
}

function deleteAdminRoleSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Delete an admin role",
    tags: ["Admin Role Management"],
    params: {
      type: "object",
      properties: {
        roleId: { type: "string", pattern: "^[0-9]+$" },
      },
      required: ["roleId"],
    },
    response: {
      200: {
        type: "object",
        properties: {
          message: { type: "string" },
        },
      },
      400: {
        type: "object",
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
      },
    },
  };
}

function getAdminPermissionsSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Get all admin permissions grouped by category",
    tags: ["Admin Role Management"],
    response: {
      200: {
        type: "object",
        properties: {
          data: { type: "object" },
        },
      },
      500: {
        type: "object",
        properties: {
          error: { type: "string" },
        },
      },
    },
  };
}

function checkAdminPermissionSchema() {
  return {
    security: [{ bearerAuth: [] }],
    summary: "Check if admin user has specific permission",
    tags: ["Admin Role Management"],
    body: {
      type: "object",
      properties: {
        userId: { type: "integer" },
        permissionType: {
          type: "string",
          enum: Object.values(ADMIN_PERMISSION_TYPE),
        },
      },
      required: ["userId", "permissionType"],
    },
    response: {
      200: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              hasPermission: { type: "boolean" },
              userId: { type: "number" },
              permissionType: { type: "string" },
            },
          },
        },
      },
      500: {
        type: "object",
        properties: {
          error: { type: "string" },
        },
      },
    },
  };
}

function seedAdminRolesSchema() {
  return {
    summary: "Seed default admin roles and permissions (setup endpoint)",
    tags: ["Admin Role Management"],
    response: {
      200: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
        },
      },
      500: {
        type: "object",
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
      },
    },
  };
}

export default registerAdminRoleManagementController;
