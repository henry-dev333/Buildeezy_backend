import { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { User } from "../../../database/entity/User";

export { registerGetProfileCompletionController };

function registerGetProfileCompletionController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/user/profile-completion",
      schema: getProfileCompletionSchema(),
      handler: async (req, reply) => {
        const userId = req.authorizedUserId;

        try {
          // Fetch only the profile completion percentage from the user record
          const user = await entityManager.findOne(User, {
            where: { id: userId },
            select: ['id', 'profileCompletionPercentage']
          });

          if (!user) {
            return reply.status(404).send({
              errors: [
                {
                  title: "Not Found",
                  detail: "User not found.",
                },
              ],
            });
          }

          return reply.status(200).send({
            data: {
              profileCompletionPercentage: user.profileCompletionPercentage || 0
            }
          });
        } catch (err) {
          console.error("Error fetching profile completion:", err);
          return reply.status(500).send({
            errors: [
              {
                title: "Internal Server Error",
                detail: "An error occurred while fetching profile completion.",
              },
            ],
          });
        }
      },
    });
  };
}

function getProfileCompletionSchema() {
  return {
    description: 'Get user profile completion percentage.',
    summary: 'Get Profile Completion',
    tags: ['user'],
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'object',
            properties: {
              profileCompletionPercentage: { type: 'number', description: 'Profile completion percentage' }
            },
            required: ['profileCompletionPercentage']
          }
        },
        required: ['data'],
      } as const),
      404: jsonApi.errorResponse('User not found.'),
      500: jsonApi.errorResponse('An error occurred while fetching profile completion.'),
    },
  };
}