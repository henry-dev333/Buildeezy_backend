import {
  FastifyInstance,
  FastifyRequest,
  onRequestAsyncHookHandler,
} from 'fastify'
import { EntityManager } from 'typeorm'
import { verifyAccessToken } from '../domain/token/accessToken'
import { authorizedRoute } from '../openapi'
import { SchemaToProperties } from '../utility/fastify-typed-route/openapi/openapi'
import { STATUS, User, USER_TYPE } from '../database/entity/User'
import { RefreshToken } from '../database/entity/RefreshToken'
import { Role, ADMIN_ROLE_TYPE, CLIENT_ROLE_TYPE } from '../database/entity/Role'
import { Permission, ADMIN_PERMISSION_TYPE, CLIENT_PERMISSION_TYPE } from '../database/entity/Permission'

export { authorizeRequestHooks, decorateFastifyWithAccountId, AuthorizeHooks }

const userIdDecoratorName = 'authorizedUserId'
const userIdDecoratorFirstName = 'authorizedUserFirstName'
const userIdDecoratorLastName = 'authorizedUserLastName'
const userTypeDecoratorName = 'authorizedUserType'
// Role and permissions decorators
const userRoleDecoratorName = 'authorizedUserRole'
const userPermissionsDecoratorName = 'authorizedUserPermissions'
const optionalUserIdDecoratorName = 'optionalAuthorizedUserId'
const optionalUserTypeDecoratorName = 'optionalAuthorizedUserType'

declare module 'fastify' {
  interface FastifyRequest {
    [userIdDecoratorName]: number
    [userIdDecoratorFirstName]: string
    [userIdDecoratorLastName]: string
    [userTypeDecoratorName]: string
    // Role and permissions (supports both admin and client)
    [userRoleDecoratorName]: Role | null
    [userPermissionsDecoratorName]: string[]
    [optionalUserIdDecoratorName]: number | undefined
    [optionalUserTypeDecoratorName]: string | undefined
  }
}

type AuthorizeHooks = {
  authorizeHook: onRequestAsyncHookHandler
  optionalAuthorizationHook: onRequestAsyncHookHandler
  authorizeAdminHook: onRequestAsyncHookHandler
  // Admin permission hooks
  requireAdminPermissionsHook: (permissions: ADMIN_PERMISSION_TYPE[], options?: {
    requireAll?: boolean;
  }) => onRequestAsyncHookHandler
  requireAdminRoleHook: (allowedRoles: ADMIN_ROLE_TYPE[]) => onRequestAsyncHookHandler
  // NEW: Client permission hooks
  requireClientPermissionsHook: (permissions: CLIENT_PERMISSION_TYPE[], options?: {
    requireAll?: boolean;
  }) => onRequestAsyncHookHandler
  requireClientRoleHook: (allowedRoles: CLIENT_ROLE_TYPE[]) => onRequestAsyncHookHandler
  // NEW: Combined permission hook (supports both admin and client permissions)
  requirePermissionsHook: (permissions: (ADMIN_PERMISSION_TYPE | CLIENT_PERMISSION_TYPE)[], options?: {
    requireAll?: boolean;
  }) => onRequestAsyncHookHandler
}

function extractBearerToken(token: string) {
  if (!token.startsWith('Bearer ')) {
    return null
  }
  return token.slice(7).trim()
}

const getRequestAccessToken = (req: FastifyRequest) => {
  return extractBearerToken(req.headers.authorization ?? '')
}

function authorizeRequestHooks({
  entityManager,
}: {
  entityManager: EntityManager
}): AuthorizeHooks {
  return {
    // ENHANCED: Authorize hook now loads role and permissions (supports both admin and client)
    authorizeHook: async (req, reply) => {
      try {
        const reqAccessToken = getRequestAccessToken(req)

        if (!reqAccessToken) {
          req.log.debug('Authorization token not found')
          return reply.status(401).send(unauthorizedResponseBody())
        }

        const { userId, userType, sessionId } = await verifyAccessToken()({
          accessToken: reqAccessToken,
        })

        const session = await entityManager.findOne(RefreshToken, {
          where: { id: sessionId },
        })
        
        // Load user with role and permissions (works for both admin and client roles)
        const user = await entityManager.findOne(User, {
          where: { id: userId, userType },
          relations: ['role', 'role.permissions'],
        })

        if (!user) {
          return reply.status(401).send(unauthorizedResponseBody())
        }

        if (user.status === STATUS.DEACTIVETED) {
          return reply.status(400).send(deactivatedUserError())
        }

        if (user.status === STATUS.BANNED) {
          return reply.status(400).send(banedUserError())
        }

        if (!session || session.userId !== user.id) {
          return reply.status(401).send(unauthorizedResponseBody())
        }

        // Set user info in request
        req[userIdDecoratorName] = userId
        req[userIdDecoratorFirstName] = user.firstName
        req[userIdDecoratorLastName] = user.lastName
        req[userTypeDecoratorName] = userType
        
        // Set role and permissions (works for both admin and client)
        req[userRoleDecoratorName] = user.role || null
        req[userPermissionsDecoratorName] = user.role?.permissions?.map(p => p.type) || []
      } catch (err) {
        req.log.debug(err, 'Request authorization failed')
        return reply.status(401).send(unauthorizedResponseBody())
      }
    },

    // UNCHANGED: Optional authorization hook
    optionalAuthorizationHook: async (req, reply) => {
      const reqAccessToken = getRequestAccessToken(req)

      if (!reqAccessToken) {
        req[optionalUserIdDecoratorName] = undefined
        return
      }
      try {
        const { userId, userType } = await verifyAccessToken()({
          accessToken: reqAccessToken,
        })
        const user = await entityManager.findOne(User, {
          where: { id: userId, userType },
        })
        if (!user) {
          req[optionalUserIdDecoratorName] = null
          req[optionalUserTypeDecoratorName] = null
        }
        req[optionalUserIdDecoratorName] = userId
        req[optionalUserTypeDecoratorName] = userType
      } catch (err) {
        req.log.debug(err, 'Request authorization failed')
        return reply.status(401).send(unauthorizedResponseBody())
      }
    },

    // Admin hook - specifically for admin access
    authorizeAdminHook: async (req, reply) => {
      const accessToken = getRequestAccessToken(req)

      if (!accessToken) {
        req.log.debug('Admin authorization token not found')
        return reply.status(401).send(unauthorizedResponseBody())
      }
      try {
        const { userId, userType } = await verifyAccessToken()({ accessToken })

        const user = await entityManager.findOne(User, {
          where: { id: userId, userType },
          relations: ['role', 'role.permissions'],
        })

        if (!user) {
          return reply.status(401).send(unauthorizedResponseBody())
        }

        // Check if user is admin type AND has admin role
        const isAdminUser = user.userType === USER_TYPE.ADMIN;
        const hasAdminRole = user.role && user.role.scope === 'admin' &&
          Object.values(ADMIN_ROLE_TYPE).includes(user.role.type as ADMIN_ROLE_TYPE);

        if (!isAdminUser || !hasAdminRole) {
          req.log.debug(`Admin access denied: userType=${user.userType}, role=${user.role?.type}`)
          return reply.status(403).send(forbiddenResponseBody())
        }

        // Set user info in request
        req[userIdDecoratorName] = userId
        req[userIdDecoratorFirstName] = user.firstName
        req[userIdDecoratorLastName] = user.lastName
        req[userTypeDecoratorName] = userType
        req[userRoleDecoratorName] = user.role
        req[userPermissionsDecoratorName] = user.role?.permissions?.map(p => p.type) || []
      } catch (err) {
        req.log.debug(err, 'Admin authorization failed')
        return reply.status(401).send(unauthorizedResponseBody())
      }
    },

    // Admin permission-based authorization hook
    requireAdminPermissionsHook: (permissions: ADMIN_PERMISSION_TYPE[], options = {}) => {
      return async (req, reply) => {
        try {
          const userId = req[userIdDecoratorName];
          const userPermissions = req[userPermissionsDecoratorName];
          const userRole = req[userRoleDecoratorName];

          if (!userId) {
            return reply.status(401).send(unauthorizedResponseBody())
          }

          // Check if user has admin role
          if (!userRole || userRole.scope !== 'admin') {
            return reply.status(403).send(adminAccessRequiredResponseBody())
          }

          // Check permissions
          const hasPermission = options.requireAll 
            ? permissions.every(p => userPermissions.includes(p))
            : permissions.some(p => userPermissions.includes(p));

          if (!hasPermission) {
            req.log.debug(`Admin permission denied: required=${permissions.join(',')}, user=${userPermissions?.join(',')}`)
            return reply.status(403).send(adminPermissionDeniedResponseBody(permissions))
          }
        } catch (err) {
          req.log.debug(err, 'Admin permission check failed')
          return reply.status(500).send(internalErrorResponseBody())
        }
      }
    },

    // Admin role-based authorization hook
    requireAdminRoleHook: (allowedRoles: ADMIN_ROLE_TYPE[]) => {
      return async (req, reply) => {
        try {
          const userId = req[userIdDecoratorName];
          const userRole = req[userRoleDecoratorName];

          if (!userId) {
            return reply.status(401).send(unauthorizedResponseBody())
          }

          if (!userRole || userRole.scope !== 'admin' || !allowedRoles.includes(userRole.type as ADMIN_ROLE_TYPE)) {
            req.log.debug(`Admin role denied: required=${allowedRoles.join(',')}, user=${userRole?.type}`)
            return reply.status(403).send(adminRoleDeniedResponseBody(allowedRoles, userRole?.type))
          }
        } catch (err) {
          req.log.debug(err, 'Admin role check failed')
          return reply.status(500).send(internalErrorResponseBody())
        }
      }
    },

    // NEW: Client permission-based authorization hook
    requireClientPermissionsHook: (permissions: CLIENT_PERMISSION_TYPE[], options = {}) => {
      return async (req, reply) => {
        try {
          const userId = req[userIdDecoratorName];
          const userPermissions = req[userPermissionsDecoratorName];
          const userRole = req[userRoleDecoratorName];

          if (!userId) {
            return reply.status(401).send(unauthorizedResponseBody())
          }

          // Check if user has client role
          if (!userRole || userRole.scope !== 'user') {
            return reply.status(403).send(clientAccessRequiredResponseBody())
          }

          // Check permissions
          const hasPermission = options.requireAll 
            ? permissions.every(p => userPermissions.includes(p))
            : permissions.some(p => userPermissions.includes(p));

          if (!hasPermission) {
            req.log.debug(`Client permission denied: required=${permissions.join(',')}, user=${userPermissions?.join(',')}`)
            return reply.status(403).send(clientPermissionDeniedResponseBody(permissions))
          }
        } catch (err) {
          req.log.debug(err, 'Client permission check failed')
          return reply.status(500).send(internalErrorResponseBody())
        }
      }
    },

    // NEW: Client role-based authorization hook
    requireClientRoleHook: (allowedRoles: CLIENT_ROLE_TYPE[]) => {
      return async (req, reply) => {
        try {
          const userId = req[userIdDecoratorName];
          const userRole = req[userRoleDecoratorName];

          if (!userId) {
            return reply.status(401).send(unauthorizedResponseBody())
          }

          if (!userRole || userRole.scope !== 'user' || !allowedRoles.includes(userRole.type as CLIENT_ROLE_TYPE)) {
            req.log.debug(`Client role denied: required=${allowedRoles.join(',')}, user=${userRole?.type}`)
            return reply.status(403).send(clientRoleDeniedResponseBody(allowedRoles, userRole?.type))
          }
        } catch (err) {
          req.log.debug(err, 'Client role check failed')
          return reply.status(500).send(internalErrorResponseBody())
        }
      }
    },

    // NEW: Combined permission hook (works for both admin and client permissions)
    requirePermissionsHook: (permissions: (ADMIN_PERMISSION_TYPE | CLIENT_PERMISSION_TYPE)[], options = {}) => {
      return async (req, reply) => {
        try {
          const userId = req[userIdDecoratorName];
          const userPermissions = req[userPermissionsDecoratorName];

          if (!userId) {
            return reply.status(401).send(unauthorizedResponseBody())
          }

          // Check permissions (works for both admin and client)
          const hasPermission = options.requireAll 
            ? permissions.every(p => userPermissions.includes(p))
            : permissions.some(p => userPermissions.includes(p));

          if (!hasPermission) {
            req.log.debug(`Permission denied: required=${permissions.join(',')}, user=${userPermissions?.join(',')}`)
            return reply.status(403).send(permissionDeniedResponseBody(permissions))
          }
        } catch (err) {
          req.log.debug(err, 'Permission check failed')
          return reply.status(500).send(internalErrorResponseBody())
        }
      }
    },
  }
}

// Response body functions
const unauthorizedResponseSchema = authorizedRoute.unauthorizedResponse()

function unauthorizedResponseBody(): SchemaToProperties<
  typeof unauthorizedResponseSchema,
  never
> {
  return {
    errors: [
      {
        title: 'Unauthorized',
        detail: unauthorizedResponseSchema.description,
      },
    ],
  }
}

function adminAccessRequiredResponseBody() {
  return {
    errors: [
      {
        title: 'Admin Access Required',
        detail: 'This endpoint requires admin access with a valid admin role',
      },
    ],
  }
}

function clientAccessRequiredResponseBody() {
  return {
    errors: [
      {
        title: 'Client Access Required',
        detail: 'This endpoint requires client access with a valid client role',
      },
    ],
  }
}

function adminPermissionDeniedResponseBody(requiredPermissions: string[]) {
  return {
    errors: [
      {
        title: 'Admin Permission Denied',
        detail: `Required admin permissions: ${requiredPermissions.join(', ')}`,
      },
    ],
  }
}

function clientPermissionDeniedResponseBody(requiredPermissions: string[]) {
  return {
    errors: [
      {
        title: 'Client Permission Denied',
        detail: `Required client permissions: ${requiredPermissions.join(', ')}`,
      },
    ],
  }
}

function permissionDeniedResponseBody(requiredPermissions: string[]) {
  return {
    errors: [
      {
        title: 'Permission Denied',
        detail: `Required permissions: ${requiredPermissions.join(', ')}`,
      },
    ],
  }
}

function adminRoleDeniedResponseBody(allowedRoles: ADMIN_ROLE_TYPE[], userRole?: string) {
  return {
    errors: [
      {
        title: 'Admin Role Access Denied',
        detail: `Required admin role: ${allowedRoles.join(' or ')}, Current role: ${userRole || 'None'}`,
      },
    ],
  }
}

function clientRoleDeniedResponseBody(allowedRoles: CLIENT_ROLE_TYPE[], userRole?: string) {
  return {
    errors: [
      {
        title: 'Client Role Access Denied',
        detail: `Required client role: ${allowedRoles.join(' or ')}, Current role: ${userRole || 'None'}`,
      },
    ],
  }
}

function deactivatedUserError() {
  return {
    errors: [
      {
        title: 'Deactiavted',
        detail:
          'Account is in deactivated state, please contact administrator to activate account.',
      },
    ],
  }
}

function banedUserError() {
  return {
    errors: [
      {
        title: 'Banned',
        detail:
          'Account is in banned state, please contact administrator to activate account.',
      },
    ],
  }
}

function forbiddenResponseBody() {
  return {
    errors: [
      {
        title: 'Forbidden',
        detail: 'Forbidden to access a route',
      },
    ],
  }
}

function internalErrorResponseBody() {
  return {
    errors: [
      {
        title: 'Internal Server Error',
        detail: 'An internal error occurred during authorization',
      },
    ],
  }
}

// Decorator function (unchanged)
function decorateFastifyWithAccountId(app: FastifyInstance) {
  app.decorateRequest(userIdDecoratorName, userIdDecoratorFactory())
  app.decorateRequest(userIdDecoratorFirstName, userFirstNameDecoratorFactory())
  app.decorateRequest(userIdDecoratorLastName, userLastNameDecoratorFactory())
  app.decorateRequest(userTypeDecoratorName, userTypeDecoratorFactory())
  app.decorateRequest(userRoleDecoratorName, userRoleDecoratorFactory())
  app.decorateRequest(userPermissionsDecoratorName, userPermissionsDecoratorFactory())
  app.decorateRequest(
    optionalUserIdDecoratorName,
    optionalUserIdDecoratorFactory()
  )
  app.decorateRequest(
    optionalUserTypeDecoratorName,
    optionalUserTypeDecoratorFactory()
  )
  return app
}

// Decorator factories (unchanged)
function userIdDecoratorFactory() {
  let userId: number | null = null
  return {
    setter: (_userId: number) => (userId = _userId),
    getter: function (this: FastifyRequest) {
      if (userId === null) {
        throw new Error(
          'Implementation error: Authorization details has not been provided. ' +
            'Did you register the authorization hook ' +
            `for '${this.method} ${this.url}' endpoint?`
        )
      }
      return userId
    },
  }
}

function userFirstNameDecoratorFactory() {
  let firstName: string | null = null
  return {
    setter: (_firstName: string) => (firstName = _firstName),
    getter: () => firstName || '',
  }
}

function userLastNameDecoratorFactory() {
  let lastName: string | null = null
  return {
    setter: (_lastName: string) => (lastName = _lastName),
    getter: () => lastName || '',
  }
}

function userTypeDecoratorFactory() {
  let userType: string | null = null
  return {
    setter: (_userType: string) => (userType = _userType),
    getter: function (this: FastifyRequest) {
      if (userType === null) {
        throw new Error(
          'Implementation error: Authorization details has not been provided. ' +
            'Did you register the authorization hook ' +
            `for '${this.method} ${this.url}' endpoint?`
        )
      }
      return userType
    },
  }
}

function userRoleDecoratorFactory() {
  let role: Role | null = null
  return {
    setter: (_role: Role | null) => (role = _role),
    getter: () => role,
  }
}

function userPermissionsDecoratorFactory() {
  let permissions: string[] = []
  return {
    setter: (_permissions: string[]) => (permissions = _permissions),
    getter: () => permissions,
  }
}

function optionalUserIdDecoratorFactory() {
  let userId: number | null = null
  return {
    setter: (_userId: number) => (userId = _userId),
    getter: () => userId,
  }
}

function optionalUserTypeDecoratorFactory() {
  let userType: string | null = null
  return {
    setter: (_userType: string) => (userType = _userType),
    getter: () => userType,
  }
}