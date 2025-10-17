import type { EntityManager } from "typeorm";
import { AppFastifyInstance, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { decryption } from "../../../utility/decryption/decryption";
import { findUserByDetails } from "../../../domain/user/findUser";
import { isPasswordValid } from "../../../domain/auth/password";
import { buildUserResource } from "../../resources/UserResource";
import { generateAccessToken } from "../../../domain/token/accessToken";
import { STATUS, USER_TYPE, User } from "../../../database/entity/User";

export { registerAdminLoginController };

function registerAdminLoginController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/admin/login",
      schema: loginSchema(),
      handler: async (req, reply) => {
        try {
          const { type: _type, credentials, rememberMe } = req.body.data;
          const decryptedData = decryption(credentials);
          const {
            email,
            password,
          }: {
            email: string;
            password: string;
          } = JSON.parse(decryptedData);

          // ENHANCED: Find user first, then load role and permissions
          const user = await findUserByDetails({ entityManager })({ email });

          if (!user) {
            return reply.status(400).send({
              errors: [
                {
                  title: "Incorrect email or password",
                  detail: "Incorrect email or password",
                },
              ],
            });
          }

          // Load user with role and permissions for admin users
          let userWithRole = user;
          if (user.userType === USER_TYPE.ADMIN) {
            const userRepository = entityManager.getRepository(User);
            const userWithRoleTemp = await userRepository.findOne({
              where: { id: user.id },
              relations: ['role', 'role.permissions']
            });
            userWithRole = userWithRoleTemp || user;
          }

          if (user.userType !== USER_TYPE.ADMIN) {
            return reply.status(401).send({
              errors: [
                {
                  title: "unauthorized",
                  detail: `unauthorized`,
                },
              ],
            });
          }

          if (user.status === STATUS.DEACTIVETED) {
            return reply.status(200).send({
              data: {
                status: user.status,
                email: user.email,
              },
            });
          }

          const validPassword = await isPasswordValid({
            triedPassword: password,
            passwordHash: user.password,
          });

          if (!validPassword && !user.isPasswordChanged) {
            return reply.status(426).send({
              errors: [
                {
                  title:
                    "Your password has expired. Please update it to continue accessing your account.",
                  detail:
                    "Your password has expired. Please update it to continue accessing your account.",
                },
              ],
            });
          }

          if (!validPassword && user.isPasswordChanged) {
            return reply.status(400).send({
              errors: [
                {
                  title: "Incorrect email or password",
                  detail: "Incorrect email or password",
                },
              ],
            });
          }

          const { accessToken, refreshToken } = await generateAccessToken({
            entityManager,
          })({
            userId: user.id,
            userType: user.userType,
            rememberMe,
          });

          // ENHANCED: Extract permissions and role information
          const userPermissions = userWithRole.role?.permissions?.map(p => p.type) || [];
          const userRole = userWithRole.role ? {
            id: userWithRole.role.id,
            name: userWithRole.role.name,
            type: userWithRole.role.type,
            scope: userWithRole.role.scope
          } : null;

          // ENHANCED: Build enhanced user resource with permissions
          const userResource = {
            ...buildUserResource(user),
            role: userRole,
            permissions: userPermissions, // Array of permission types
            permissionsCount: userPermissions.length
          };

          return reply.status(200).send({
            data: {
              ...userResource,
              session: { accessToken, refreshToken },
            },
          });
        } catch (error) {
          console.log("🚀 ~ handler: ~ error:", error);
          return reply.status(500).send({
            errors: [
              {
                title: "Internal Server Error",
                detail: "Internal Server Error",
              },
            ],
          });
        }
      },
    });

    // ENHANCED: Add /admin/me endpoint for getting current user with permissions
    app.typedRoute({
      method: "GET",
      url: "/admin/me",
      schema: getMeSchema(),
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;

          // Find user with role and permissions
          const userRepository = entityManager.getRepository(User);
          const user = await userRepository.findOne({
            where: { 
              id: userId, 
              userType: USER_TYPE.ADMIN 
            },
            relations: ['role', 'role.permissions']
          });

          if (!user) {
            return reply.status(404).send({
              errors: [
                {
                  title: "User not found",
                  detail: "Admin user not found",
                },
              ],
            });
          }

          // Extract permissions and role information
          const userPermissions = user.role?.permissions?.map(p => p.type) || [];
          const userRole = user.role ? {
            id: user.role.id,
            name: user.role.name,
            type: user.role.type,
            scope: user.role.scope
          } : null;

          // Build user resource with permissions
          const userResource = {
            ...buildUserResource(user),
            role: userRole,
            permissions: userPermissions,
            permissionsCount: userPermissions.length
          };

          return reply.status(200).send({
            data: userResource,
          });

        } catch (error) {
          console.log("🚀 ~ /admin/me error:", error);
          return reply.status(500).send({
            errors: [
              {
                title: "Internal Server Error",
                detail: "Internal Server Error",
              },
            ],
          });
        }
      },
    });
  };
}

const description = `login is used to sign in using email and password.`;

function loginSchema() {
  return {
    summary: "Sign in using email",
    description,
    tags: ["admin"],
    consumes: ["application/json"],
    produces: ["application/json"],

    body: jsonApi.object({
      properties: {
        data: {
          type: "object",
          properties: {
            type: jsonApi.type("credentials"),
            credentials: { type: "string" },
            rememberMe: { type: "boolean", default: false },
          },
          required: ["type", "credentials"],
        } as const,
      },
      required: ["data"],
    } as const),

    response: {
      200: {
        description: "User logged in successfully",
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [
                ref("AuthenticatedUser"),
                {
                  type: "object",
                  properties: {
                    role: {
                      type: "object",
                      properties: {
                        id: { type: "number" },
                        name: { type: "string" },
                        type: { type: "string" },
                        scope: { type: "string" }
                      },
                      nullable: true
                    },
                    permissions: {
                      type: "array",
                      items: { type: "string" },
                      description: "Array of permission types user has access to"
                    },
                    permissionsCount: {
                      type: "number",
                      description: "Total number of permissions user has"
                    }
                  }
                }
              ]
            },
          },
          required: ["data"],
        } as const),
      },
      400: jsonApi.errorResponse("Incorrect email or password"),
      401: jsonApi.errorResponse("unauthorized"),
      503: jsonApi.errorResponse("Invalid data"),
      426: jsonApi.errorResponse(
        "Your password has expired. Please update it to continue accessing your account."
      ),
      500: {
        description: "Internal server error",
        ...jsonApi.object({
          properties: {
            errors: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  detail: { type: "string" }
                }
              }
            }
          },
          required: ["errors"],
        } as const),
      },
    } as const,
  };
}

function getMeSchema() {
  return {
    summary: "Get current admin user profile with permissions",
    description: "Retrieve the current authenticated admin user's profile including role and permissions",
    tags: ["admin"],
    security: [{ bearerAuth: [] }],
    produces: ["application/json"],

    response: {
      200: {
        description: "User profile retrieved successfully",
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [
                ref("AuthenticatedUser"),
                {
                  type: "object",
                  properties: {
                    role: {
                      type: "object",
                      properties: {
                        id: { type: "number" },
                        name: { type: "string" },
                        type: { type: "string" },
                        scope: { type: "string" }
                      },
                      nullable: true
                    },
                    permissions: {
                      type: "array",
                      items: { type: "string" },
                      description: "Array of permission types user has access to"
                    },
                    permissionsCount: {
                      type: "number",
                      description: "Total number of permissions user has"
                    }
                  }
                }
              ]
            },
          },
          required: ["data"],
        } as const),
      },
      404: {
        description: "User not found",
        ...jsonApi.object({
          properties: {
            errors: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  detail: { type: "string" }
                }
              }
            }
          },
          required: ["errors"],
        } as const),
      },
      500: {
        description: "Internal server error",
        ...jsonApi.object({
          properties: {
            errors: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  detail: { type: "string" }
                }
              }
            }
          },
          required: ["errors"],
        } as const),
      },
    } as const,
  };
}