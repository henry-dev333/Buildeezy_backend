import type { EntityManager } from "typeorm";
import { AppFastifyInstance, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { decryption } from "../../../utility/decryption/decryption";
import { findUserByDetails } from "../../../domain/user/findUser";
import { isPasswordValid } from "../../../domain/auth/password";
import { buildUserResource } from "../../resources/UserResource";
import { generateAccessToken } from "../../../domain/token/accessToken";
import { STATUS, User } from "../../../database/entity/User";

export { registerLoginController };

function registerLoginController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/login",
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

          // ENHANCED: Load user with role and permissions
          const user = await entityManager.findOne(User, {
            where: { email },
            relations: ["role", "role.permissions"],
          });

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

          // FIXED: Handle deactivated user with correct error message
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

          // Build the base user resource
          const userResource = buildUserResource(user);

          // NEW: Build permissions response with proper types
          const permissions =
            user.role?.permissions?.map((p) => ({
              id: p.id,
              name: p.name,
              type: p.type,
              category: p.category,
              scope: p.scope,
            })) || [];

          const roleInfo = user.role
            ? {
                id: user.role.id,
                name: user.role.name,
                type: user.role.type,
                scope: user.role.scope,
                description: user.role.description || "",
              }
            : null;

          // FIXED: Return data in correct structure
          return reply.status(200).send({
            data: {
              ...userResource,
              // Override with enhanced session data
              session: {
                accessToken,
                refreshToken,
                // Include role and permissions in session
                role: roleInfo,
                permissions: permissions,
                permissionTypes: permissions.map((p) => p.type),
              },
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
  };
}

const description = `login is used to sign in using email and password.`;

function loginSchema() {
  return {
    summary: "Sign in using email",
    description,
    tags: ["authentication"],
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
        type: "object",
        properties: {
          data: { type: "object" },
        },
      },
      400: jsonApi.errorResponse("Incorrect email or password"),
      500: jsonApi.errorResponse("Internal Server Error"),
      426: jsonApi.errorResponse(
        "Your password has expired. Please update it to continue accessing your account."
      ),
    } as const,
  };
}
