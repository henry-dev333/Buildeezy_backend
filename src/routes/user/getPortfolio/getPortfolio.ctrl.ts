import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { PortfolioProject } from "../../../database/entity/PortfolioProject";
import { jsonApi } from '../../../utility/fastify-json-api-schema';

export { registerGetPortfolioController };

function registerGetPortfolioController(
  app: FastifyInstance
) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/portfolio/:portfolioId",
      schema: getPortfolioProjectSchema(),
      handler: async (req, reply) => {
        console.log("API Hit")
        const { portfolioId } = req.params as { portfolioId: number };

        try {

          // Fetch portfolio projects based on the filter criteria
          const portfolioProject = await entityManager.findOne(PortfolioProject, {
            where: {id: portfolioId},
            relations: ["user", "jobLink", "files"],
          });

          if (!portfolioProject) {
            return reply.status(404).send({
              errors: [
                {
                  title: "Not Found"
                },
              ],
            });
          }

          const formattedPortfolio = buildgetProfleResource(portfolioProject);

          return reply.status(200).send({ data: formattedPortfolio })
        } catch (err) {
          console.error("Error fetching user portfolio projects:", err);
          return reply.status(500).send({
            errors: [
              {
                title: "Internal Server Error",
                detail:
                  "An error occurred while retrieving the portfolio projects.",
              },
            ],
          });
        }
      },
    });
  };
}

export const getPortfolioProjectSchema = () => ({
  tags: ['portfolio'],
  description: 'Get a portfolio project by ID',
  params: {
    type: 'object',
    properties: {
      portfolioId: { type: 'integer' },
    },
    required: ['portfolioId'],
  },
  response: {
    200: {
        description: 'Reviews fetched successfully.',
        ...jsonApi.object({
            properties: {
                data: {
                    type: 'object'
                },
            },
            required: ['data'],
        } as const),
    },
    404: jsonApi.errorResponse('No portfolio projects found.'),
    500: jsonApi.errorResponse('An error occurred while retrieving the portfolio projects.'),
  },
});

const buildgetProfleResource = (project) => ({
    projectId: project.id,
    title: project.title,
    role: project.role,
    description: project.project_description,
    skills: project.skills,
    status: project.status,
    user: {
      userId: project.user?.id,
      name: project.user?.firstName,
      lastName: project.user?.lastName
    },
    thumbnail: project.thumbnail ? project.thumbnail.url : null,
    files: project.files?.map((file) => ({
      name: file.name,
      url: file.url,
      type: file.type,
      size: file.size,
    })) || [],
    jobLink: project.jobLink
      ? {
          id: project.jobLink.id,
          title: project.jobLink.title,
        }
      : null,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
});
