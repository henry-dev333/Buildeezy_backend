// controllers/user/userRoleManagement.controller.ts
import { EntityManager } from 'typeorm';
import { AppFastifyInstance } from '../../../openapi';
import { 
  assignRoleToUser,
  createClientRole,
  getUserTeamMembers,
  inviteTeamMember,
  getAvailableRoles,
  checkUserPermission
} from '../../../domain/user/userRoleManagement.service';
import { CLIENT_ROLE_TYPE } from '../../../database/entity/Role';
import { CLIENT_PERMISSION_TYPE, ADMIN_PERMISSION_TYPE } from '../../../database/entity/Permission';
import { AuthorizeHooks } from '../../authorizeRequestHook';
import { USER_TYPE, STATUS, User } from '../../../database/entity/User';
import { 
  getInvitationByToken,
  acceptInvitationNewUser,
  acceptInvitationExistingUser,
  enhancedInviteTeamMember,
  getTeamInvitations,
  resendTeamInvitation,
  cancelTeamInvitation
} from '../../../domain/user/invitationAcceptance.service';

export function registerUserRoleManagementController(app: AppFastifyInstance) {
    return ({ 
      entityManager, 
      authorizeHooks 
    }: { 
      entityManager: EntityManager;
      authorizeHooks: AuthorizeHooks;
    }) => {
      
      // Assign Role to User - Requires appropriate permissions
      app.route({
        method: 'POST',
        url: '/users/:userId/assign-role',
        preHandler: [authorizeHooks.authorizeHook],
        schema: assignRoleSchema(),
        handler: async (req, reply) => {
          try {
            const { userId } = req.params as any;
            const { roleId } = req.body as any;
            const assignedBy = req.authorizedUserId;
  
            const assignRoleService = assignRoleToUser({ entityManager });
            const result = await assignRoleService({
              userId: parseInt(userId),
              roleId,
              assignedBy,
            });
  
            return reply.status(200).send(result);
          } catch (err: any) {
            console.error('Error assigning role:', err);
            return reply.status(400).send({ 
              error: 'Failed to assign role',
              message: err.message 
            });
          }
        },
      });
  
      // Create Client/Vendor Role - Requires team creation permissions
      app.route({
        method: 'POST',
        url: '/client-roles',
        preHandler: [authorizeHooks.authorizeHook],
        schema: createClientRoleSchema(),
        handler: async (req, reply) => {
          try {
            const { name, type, description, permissionIds } = req.body as any;
            const createdBy = req.authorizedUserId;
  
            const createRoleService = createClientRole({ entityManager });
            const result = await createRoleService({
              name,
              type,
              description,
              permissionIds,
              createdBy,
            });
  
            return reply.status(201).send({
              data: {
                id: result.role.id,
                name: result.role.name,
                type: result.role.type,
                description: result.role.description,
                permissionsCount: result.permissionsCount,
                createdAt: result.role.createdAt,
              },
              message: 'Client role created successfully'
            });
          } catch (err: any) {
            console.error('Error creating client role:', err);
            return reply.status(400).send({ 
              error: 'Failed to create client role',
              message: err.message 
            });
          }
        },
      });
  
      // Get User's Team Members - Requires team management permissions
      app.route({
        method: 'GET',
        url: '/users/team-members',
        preHandler: [authorizeHooks.authorizeHook],
        schema: getTeamMembersSchema(),
        handler: async (req, reply) => {
          try {
            const { page, pageSize } = req.query as any;
            const userId = req.authorizedUserId;
  
            const getTeamService = getUserTeamMembers({ entityManager });
            const result = await getTeamService({ userId, page, pageSize });
  
            return reply.status(200).send(result);
          } catch (err: any) {
            console.error('Error fetching team members:', err);
            return reply.status(400).send({ 
              error: 'Failed to fetch team members',
              message: err.message 
            });
          }
        },
      });
  
      // Invite Team Member - Requires team invitation permissions
      app.route({
        method: 'POST',
        url: '/users/invite-team-member',
        preHandler: [authorizeHooks.authorizeHook],
        schema: inviteTeamMemberSchema(),
        handler: async (req, reply) => {
          try {
            const { email, firstName, lastName, roleId, userType } = req.body as any;
            const invitedBy = req.authorizedUserId;
  
            const inviteService = inviteTeamMember({ entityManager });
            const result = await inviteService({
              invitedBy,
              email,
              firstName,
              lastName,
              roleId,
              userType,
            });
  
            return reply.status(201).send(result);
          } catch (err: any) {
            console.error('Error inviting team member:', err);
            return reply.status(400).send({ 
              error: 'Failed to invite team member',
              message: err.message 
            });
          }
        },
      });
  
      // Get Available Roles - Returns roles user can assign
      app.route({
        method: 'GET',
        url: '/roles/available',
        preHandler: [authorizeHooks.authorizeHook],
        schema: getAvailableRolesSchema(),
        handler: async (req, reply) => {
          try {
            const { scope } = req.query as any;
            const userId = req.authorizedUserId;
  
            const getRolesService = getAvailableRoles({ entityManager });
            const result = await getRolesService({ userId, scope });
  
            return reply.status(200).send({
              data: result
            });
          } catch (err: any) {
            console.error('Error fetching available roles:', err);
            return reply.status(400).send({ 
              error: 'Failed to fetch available roles',
              message: err.message 
            });
          }
        },
      });
  
      // Check User Permission - Check if user has specific permission
      app.route({
        method: 'POST',
        url: '/users/check-permission',
        preHandler: [authorizeHooks.authorizeHook],
        schema: checkPermissionSchema(),
        handler: async (req, reply) => {
          try {
            const { userId, permissionType } = req.body as any;
            const requestingUserId = req.authorizedUserId;
  
            // Users can check their own permissions, or admins can check anyone's
            if (userId !== requestingUserId) {
              const checkAdminService = checkUserPermission({ entityManager });
              const isAdmin = await checkAdminService({
                userId: requestingUserId,
                permissionType: ADMIN_PERMISSION_TYPE.MANAGE_USERS,
              });
  
              if (!isAdmin) {
                return reply.status(403).send({
                  error: 'Cannot check permissions for other users'
                });
              }
            }
  
            const checkPermissionService = checkUserPermission({ entityManager });
            const hasPermission = await checkPermissionService({ userId, permissionType });
  
            return reply.status(200).send({
              data: {
                hasPermission,
                userId,
                permissionType,
              }
            });
          } catch (err: any) {
            console.error('Error checking permission:', err);
            return reply.status(500).send({ error: 'Internal Server Error' });
          }
        },
      });
  
      // Get User's Role and Permissions - Get current user's role info
      app.route({
        method: 'GET',
        url: '/users/my-role',
        preHandler: [authorizeHooks.authorizeHook],
        schema: getMyRoleSchema(),
        handler: async (req, reply) => {
          try {
            const userId = req.authorizedUserId;
            const userRole = req.authorizedUserRole;
            const userPermissions = req.authorizedUserPermissions;
  
            return reply.status(200).send({
              data: {
                userId,
                role: userRole ? {
                  id: userRole.id,
                  name: userRole.name,
                  type: userRole.type,
                  description: userRole.description,
                  scope: userRole.scope,
                } : null,
                permissions: userPermissions,
              }
            });
          } catch (err: any) {
            console.error('Error fetching user role:', err);
            return reply.status(500).send({ error: 'Internal Server Error' });
          }
        },
      });
  
      // Remove User from Team - Requires team management permissions
      app.route({
        method: 'DELETE',
        url: '/users/:userId/remove-from-team',
        preHandler: [authorizeHooks.authorizeHook],
        schema: removeFromTeamSchema(),
        handler: async (req, reply) => {
          try {
            const { userId } = req.params as any;
            const managerId = req.authorizedUserId;
  
            // Check if user can manage team
            const checkPermissionService = checkUserPermission({ entityManager });
            const canManageTeam = await checkPermissionService({
              userId: managerId,
              permissionType: CLIENT_PERMISSION_TYPE.MANAGE_TEAM_MEMBERS,
            });
  
            if (!canManageTeam) {
              return reply.status(403).send({
                error: 'Insufficient permissions to remove team members'
              });
            }
  
            // Check if the user to be removed was invited by the manager
            const targetUser = await entityManager.findOne(User, {
              where: { id: parseInt(userId), invitedByUserId: managerId }
            });
  
            if (!targetUser) {
              return reply.status(404).send({
                error: 'Team member not found or not managed by you'
              });
            }
  
            // Remove role and deactivate user
            targetUser.roleId = null;
            targetUser.status = STATUS.DEACTIVETED;
            await entityManager.save(targetUser);
  
            return reply.status(200).send({
              message: 'User removed from team successfully'
            });
          } catch (err: any) {
            console.error('Error removing user from team:', err);
            return reply.status(500).send({ error: 'Internal Server Error' });
          }
        },
      });

      app.route({
        method: 'GET',
        url: '/invitations/:token',
        schema: getInvitationByTokenSchema(),
        handler: async (req, reply) => {
          try {
            const { token } = req.params as any;
      
            const getInvitationService = getInvitationByToken({ entityManager });
            const result = await getInvitationService({ token });
      
            return reply.status(200).send({ data: result });
          } catch (err: any) {
            console.error('Error fetching invitation:', err);
            return reply.status(400).send({ 
              error: 'Failed to fetch invitation',
              message: err.message 
            });
          }
        },
      });
      
      // Accept invitation for new users (create account)
      app.route({
        method: 'POST',
        url: '/invitations/:token/accept-new-user',
        schema: acceptInvitationNewUserSchema(),
        handler: async (req, reply) => {
          try {
            const { token } = req.params as any;
            const { password, phoneNumber } = req.body as any;
      
            const acceptService = acceptInvitationNewUser({ entityManager });
            const result = await acceptService({ token, password, phoneNumber });
      
            return reply.status(200).send(result);
          } catch (err: any) {
            console.error('Error accepting invitation for new user:', err);
            return reply.status(400).send({ 
              error: 'Failed to accept invitation',
              message: err.message 
            });
          }
        },
      });
      
      // Accept invitation for existing users
      app.route({
        method: 'POST',
        url: '/invitations/:token/accept-existing-user',
        preHandler: [authorizeHooks.authorizeHook],
        schema: acceptInvitationExistingUserSchema(),
        handler: async (req, reply) => {
          try {
            const { token } = req.params as any;
            const userId = req.authorizedUserId;
      
            const acceptService = acceptInvitationExistingUser({ entityManager });
            const result = await acceptService({ token, userId });
      
            return reply.status(200).send(result);
          } catch (err: any) {
            console.error('Error accepting invitation for existing user:', err);
            return reply.status(400).send({ 
              error: 'Failed to accept invitation',
              message: err.message 
            });
          }
        },
      });
      
      // Enhanced invite team member (creates invitation tokens)
      app.route({
        method: 'POST',
        url: '/users/invite-team-member-enhanced',
        preHandler: [authorizeHooks.authorizeHook],
        schema: enhancedInviteTeamMemberSchema(),
        handler: async (req, reply) => {
          try {
            const { email, firstName, lastName, roleId, userType } = req.body as any;
            const invitedBy = req.authorizedUserId;
      
            const inviteService = enhancedInviteTeamMember({ entityManager });
            const result = await inviteService({
              invitedBy,
              email,
              firstName,
              lastName,
              roleId,
              userType,
            });
      
            return reply.status(201).send(result);
          } catch (err: any) {
            console.error('Error inviting team member:', err);
            return reply.status(400).send({ 
              error: 'Failed to invite team member',
              message: err.message 
            });
          }
        },
      });
      
      // Get team invitations
      app.route({
        method: 'GET',
        url: '/team/invitations',
        preHandler: [authorizeHooks.authorizeHook],
        schema: getTeamInvitationsSchema(),
        handler: async (req, reply) => {
          try {
            const { page, pageSize, status } = req.query as any;
            const userId = req.authorizedUserId;
      
            const getInvitationsService = getTeamInvitations({ entityManager });
            const result = await getInvitationsService({
              userId,
              page,
              pageSize,
              status
            });
      
            return reply.status(200).send(result);
          } catch (err: any) {
            console.error('Error fetching team invitations:', err);
            return reply.status(400).send({ 
              error: 'Failed to fetch team invitations',
              message: err.message 
            });
          }
        },
      });
      
      // Resend team invitation
      app.route({
        method: 'POST',
        url: '/team/invitations/:invitationId/resend',
        preHandler: [authorizeHooks.authorizeHook],
        schema: resendInvitationSchema(),
        handler: async (req, reply) => {
          try {
            const { invitationId } = req.params as any;
            const userId = req.authorizedUserId;
      
            const resendService = resendTeamInvitation({ entityManager });
            const result = await resendService({
              userId,
              invitationId: parseInt(invitationId)
            });
      
            return reply.status(200).send(result);
          } catch (err: any) {
            console.error('Error resending invitation:', err);
            return reply.status(400).send({ 
              error: 'Failed to resend invitation',
              message: err.message 
            });
          }
        },
      });
      
      // Cancel team invitation
      app.route({
        method: 'DELETE',
        url: '/team/invitations/:invitationId',
        preHandler: [authorizeHooks.authorizeHook],
        schema: cancelInvitationSchema(),
        handler: async (req, reply) => {
          try {
            const { invitationId } = req.params as any;
            const userId = req.authorizedUserId;
      
            const cancelService = cancelTeamInvitation({ entityManager });
            const result = await cancelService({
              userId,
              invitationId: parseInt(invitationId)
            });
      
            return reply.status(200).send(result);
          } catch (err: any) {
            console.error('Error cancelling invitation:', err);
            return reply.status(400).send({ 
              error: 'Failed to cancel invitation',
              message: err.message 
            });
          }
        },
      });

      // Add this to your controller for debugging
// app.route({
//   method: 'GET',
//   url: '/test-invitation/:token',
//   handler: async (req, reply) => {
//     try {
//       const { token } = req.params as any;
//       console.log('🧪 Testing token:', token);
      
//       // Check if invitation exists in database
//       const invitation = await entityManager.findOne('InvitationToken', {
//         where: { token },
//         relations: ['role', 'invitedBy']
//       });

//       if (!invitation) {
//         return reply.status(404).send({ 
//           error: 'Invitation not found',
//           token: token,
//           message: 'No invitation found with this token in database'
//         });
//       }

//       return reply.send({
//         success: true,
//         found: true,
//         status: invitation.status,
//         email: invitation.email,
//         firstName: invitation.firstName,
//         roleName: invitation.role?.name,
//         inviterName: invitation.invitedBy?.firstName,
//         expiresAt: invitation.expiresAt,
//         isExpired: invitation.expiresAt < new Date(),
//         token: token
//       });
//     } catch (error) {
//       console.error('Test invitation error:', error);
//       return reply.status(500).send({ 
//         error: error.message,
//         token: token 
//       });
//     }
//   }
// });

    };
}
  
  // Schema definitions
  function assignRoleSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Assign role to user',
      tags: ['User Role Management'],
      params: {
        type: 'object',
        properties: {
          userId: { type: 'string'}
        },
        required: ['userId'],
      },
      body: {
        type: 'object',
        properties: {
          roleId: { type: 'integer', minimum: 1 },
        },
        required: ['roleId'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                email: { type: 'string' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                roleId: { type: 'number' },
                roleName: { type: 'string' },
              },
            },
          },
        },
        400: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
    }
}

  
  function createClientRoleSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Create a new client/vendor role',
      tags: ['User Role Management'],
      body: {
        type: 'object',
        properties: {
          name: { 
            type: 'string',
            minLength: 1,
            maxLength: 100,
          },
          type: {
            type: 'string',
            enum: Object.values(CLIENT_ROLE_TYPE),
          },
          description: {
            type: 'string',
            maxLength: 500,
          },
          permissionIds: {
            type: 'array',
            items: { type: 'integer' },
          },
        },
        required: ['name', 'type'],
      },
      response: {
        201: {
          type: 'object',
          properties: {
            data: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                name: { type: 'string' },
                type: { type: 'string' },
                description: { type: 'string' },
                permissionsCount: { type: 'number' },
                createdAt: { type: 'string' },
              },
            },
            message: { type: 'string' },
          },
        },
      },
    };
  }
  
  function getTeamMembersSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Get team members',
      tags: ['User Role Management'],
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
                  role: {
                    type: 'object',
                    nullable: true,
                    properties: {
                      id: { type: 'number' },
                      name: { type: 'string' },
                      type: { type: 'string' },
                    },
                  },
                  createdAt: { type: 'string' },
                  isVerified: { type: 'boolean' },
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
  
  function inviteTeamMemberSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Invite team member with role',
      tags: ['User Role Management'],
      body: {
        type: 'object',
        properties: {
          email: { 
            type: 'string',
            format: 'email',
          },
          firstName: { 
            type: 'string',
            minLength: 1,
            maxLength: 50,
          },
          lastName: { 
            type: 'string',
            maxLength: 50,
          },
          roleId: { 
            type: 'integer',
            minimum: 1,
          },
          userType: {
            type: 'string',
            enum: Object.values(USER_TYPE),
            default: USER_TYPE.CLIENT,
          },
        },
        required: ['email', 'firstName', 'roleId'],
      },
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                email: { type: 'string' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                tempPassword: { type: 'string' },
              },
            },
          },
        },
      },
    };
  }
  
  function getAvailableRolesSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Get available roles for assignment',
      tags: ['User Role Management'],
      querystring: {
        type: 'object',
        properties: {
          scope: {
            type: 'string',
            enum: ['admin', 'user'],
            default: 'user',
          },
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
                },
              },
            },
          },
        },
      },
    };
  }
  
  function checkPermissionSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Check if user has specific permission',
      tags: ['User Role Management'],
      body: {
        type: 'object',
        properties: {
          userId: { type: 'integer' },
          permissionType: { type: 'string' },
        },
        required: ['userId', 'permissionType'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'object',
              properties: {
                hasPermission: { type: 'boolean' },
                userId: { type: 'number' },
                permissionType: { type: 'string' },
              },
            },
          },
        },
      },
    };
  }
  
  function getMyRoleSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Get current user role and permissions',
      tags: ['User Role Management'],
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'object',
              properties: {
                userId: { type: 'number' },
                role: {
                  type: 'object',
                  nullable: true,
                  properties: {
                    id: { type: 'number' },
                    name: { type: 'string' },
                    type: { type: 'string' },
                    description: { type: 'string' },
                    scope: { type: 'string' },
                  },
                },
                permissions: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
            },
          },
        },
      },
    };
  }
  
  function removeFromTeamSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Remove user from team',
      tags: ['User Role Management'],
      params: {
        type: 'object',
        properties: {
          userId: { type: 'string',}
        },
        required: ['userId'],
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

  function getInvitationByTokenSchema() {
    return {
      summary: 'Get invitation details by token',
      tags: ['Team Invitations'],
      params: {
        type: 'object',
        properties: {
          token: { type: 'string' }
        },
        required: ['token'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'object',
              properties: {
                invitation: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    email: { type: 'string' },
                    firstName: { type: 'string' },
                    lastName: { type: 'string' },
                    role: {
                      type: 'object',
                      properties: {
                        id: { type: 'number' },
                        name: { type: 'string' },
                        type: { type: 'string' },
                        permissions: {
                          type: 'array',
                          items: { type: 'string' },
                        },
                      },
                    },
                    invitedBy: {
                      type: 'object',
                      properties: {
                        firstName: { type: 'string' },
                        lastName: { type: 'string' },
                        email: { type: 'string' },
                      },
                    },
                    expiresAt: { type: 'string' },
                    createdAt: { type: 'string' },
                  },
                },
                isExistingUser: { type: 'boolean' },
                needsPasswordSetup: { type: 'boolean' },
              },
            },
          },
        },
      },
    };
  }
  
  function acceptInvitationNewUserSchema() {
    return {
      summary: 'Accept invitation and create new account',
      tags: ['Team Invitations'],
      params: {
        type: 'object',
        properties: {
          token: { type: 'string' }
        },
        required: ['token'],
      },
      body: {
        type: 'object',
        properties: {
          password: { 
            type: 'string',
            minLength: 8,
          },
          phoneNumber: { 
            type: 'string',
          },
        },
        required: ['password'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                email: { type: 'string' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                role: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    name: { type: 'string' },
                    type: { type: 'string' },
                  },
                },
                teamOwner: {
                  type: 'object',
                  properties: {
                    firstName: { type: 'string' },
                    lastName: { type: 'string' },
                    email: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    };
  }
  
  function acceptInvitationExistingUserSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Accept invitation for existing user',
      tags: ['Team Invitations'],
      params: {
        type: 'object',
        properties: {
          token: { type: 'string' }
        },
        required: ['token'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                email: { type: 'string' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                role: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    name: { type: 'string' },
                    type: { type: 'string' },
                  },
                },
                teamOwner: {
                  type: 'object',
                  properties: {
                    firstName: { type: 'string' },
                    lastName: { type: 'string' },
                    email: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    };
  }
  
  function enhancedInviteTeamMemberSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Enhanced invite team member with token system',
      tags: ['Team Invitations'],
      body: {
        type: 'object',
        properties: {
          email: { 
            type: 'string',
            format: 'email',
          },
          firstName: { 
            type: 'string',
            minLength: 1,
            maxLength: 50,
          },
          lastName: { 
            type: 'string',
            maxLength: 50,
          },
          roleId: { 
            type: 'integer',
            minimum: 1,
          },
          userType: {
            type: 'string',
            enum: Object.values(USER_TYPE),
            default: USER_TYPE.CLIENT,
          },
        },
        required: ['email', 'firstName', 'roleId'],
      },
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            invitation: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                token: { type: 'string' },
                email: { type: 'string' },
                expiresAt: { type: 'string' },
              },
            },
            invitationLink: { type: 'string' },
          },
        },
      },
    };
  }
  
  function getTeamInvitationsSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Get team invitations',
      tags: ['Team Invitations'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', default: 1, minimum: 1 },
          pageSize: { type: 'integer', default: 10, minimum: 1, maximum: 100 },
          status: { 
            type: 'string',
            enum: ['pending', 'accepted', 'expired', 'cancelled', 'all'],
            default: 'pending'
          },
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
                  email: { type: 'string' },
                  firstName: { type: 'string' },
                  lastName: { type: 'string' },
                  role: {
                    type: 'object',
                    nullable: true,
                    properties: {
                      id: { type: 'number' },
                      name: { type: 'string' },
                      type: { type: 'string' },
                    },
                  },
                  status: { type: 'string' },
                  expiresAt: { type: 'string' },
                  createdAt: { type: 'string' },
                  acceptedAt: { type: 'string', nullable: true },
                  acceptedBy: {
                    type: 'object',
                    nullable: true,
                    properties: {
                      id: { type: 'number' },
                      firstName: { type: 'string' },
                      lastName: { type: 'string' },
                    },
                  },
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
  
  function resendInvitationSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Resend team invitation',
      tags: ['Team Invitations'],
      params: {
        type: 'object',
        properties: {
          invitationId: { type: 'string' }
        },
        required: ['invitationId'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            invitationLink: { type: 'string' },
            expiresAt: { type: 'string' },
          },
        },
      },
    };
  }
  
  function cancelInvitationSchema() {
    return {
      security: [{ bearerAuth: [] }],
      summary: 'Cancel team invitation',
      tags: ['Team Invitations'],
      params: {
        type: 'object',
        properties: {
          invitationId: { type: 'string' }
        },
        required: ['invitationId'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
          },
        },
      },
    };
  }

  export default registerUserRoleManagementController;