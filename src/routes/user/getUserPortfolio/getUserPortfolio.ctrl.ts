import { EntityManager } from 'typeorm';
import { AppFastifyInstance } from '../../../openapi';
import { jsonApi } from '../../../utility/fastify-json-api-schema';
import { PortfolioProject } from '../../../database/entity/PortfolioProject';
import { buildUserPortfolios } from '../../resources/UserResource';

export { registerGetUserPortfolioController };

function registerGetUserPortfolioController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/users/:userId/portfolio',
      schema: getUserPortfolioSchema(),
      handler: async (req, reply) => {
        const { userId } = req.params;
        const { projectId } = req.query;

        try {
          // If projectId is provided and valid, filter by projectId as well
          const whereClause: any = {
            user: { id: parseInt(userId, 10) },
          };

          if (projectId) {
            const numericProjectId = parseInt(projectId, 10);
            if (isNaN(numericProjectId)) {
              return reply.status(400).send({
                errors: [
                  {
                    title: 'Bad Request',
                    detail: `'projectId' must be a valid numeric ID.`,
                  },
                ],
              });
            }
            whereClause.id = numericProjectId;
          }

          // Fetch portfolio projects based on the filter criteria
          const portfolioProjects = await entityManager.find(PortfolioProject, {
            where: whereClause,
            relations: ['user', 'jobLink', 'files'],
          });

          if (!portfolioProjects || portfolioProjects.length === 0) {
            return reply.status(404).send({
              errors: [
                {
                  title: 'Not Found',
                  detail: `No portfolio projects found for user with ID ${userId}${
                    projectId ? ` and project ID ${projectId}` : ''
                  }.`,
                },
              ],
            });
          }

          // Format the portfolio projects using the helper function
          const formattedPortfolios = buildUserPortfolios(portfolioProjects);

          return reply.status(200).send({
            data: formattedPortfolios,
          });
        } catch (err) {
          console.error('Error fetching user portfolio projects:', err);
          return reply.status(500).send({
            errors: [
              {
                title: 'Internal Server Error',
                detail: 'An error occurred while retrieving the portfolio projects.',
              },
            ],
          });
        }
      },
    });
  };
}

function getUserPortfolioSchema() {
  return {
    description: 'Get all portfolio projects for a specific user.',
    summary: 'Get User Portfolio Projects',
    tags: ['portfolio'],
    params: jsonApi.object({
      properties: {
        userId: { type: 'string', description: 'The ID of the user' },
      },
      required: ['userId'],
    }),
    querystring: jsonApi.object({
      properties: {
        projectId: { type: 'string', description: 'The ID of the portfolio project (optional)' },
      },
    }),
    response: {
        200: {
            description: 'Reviews fetched successfully.',
            ...jsonApi.object({
                properties: {
                    data: {
                        type: 'array',
                        items: {
                            type: 'object'
                        },
                    },
                },
                required: ['data'],
            } as const),
        },
        400: jsonApi.object({
            properties: {
            errors: { type: 'object' }
            },
            required: ['errors'],
        } as const),
      404: jsonApi.errorResponse('No portfolio projects found.'),
      500: jsonApi.errorResponse('An error occurred while retrieving the portfolio projects.'),
    },
  };
}
