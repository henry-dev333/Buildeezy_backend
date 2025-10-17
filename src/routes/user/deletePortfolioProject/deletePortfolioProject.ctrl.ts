import { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { PortfolioProject } from "../../../database/entity/PortfolioProject";
import { updateProfileCompletionPercentage } from "../../../domain/user/updateProfileCompletion";

export { registerDeletePortfolioProjectController };

function registerDeletePortfolioProjectController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "DELETE",
      url: "/user/portfolio/:projectId",
      schema: deletePortfolioProjectSchema(),
      handler: async (req, reply) => {
        const { projectId } = req.params;
        const userId = req.authorizedUserId;

        try {
          // Find the project and verify ownership  
          const projectIdNum = parseInt(projectId, 10);
          if (isNaN(projectIdNum)) {
            return reply.status(400).send({
              errors: [
                {
                  title: "Bad Request",
                  detail: "Invalid project ID format.",
                },
              ],
            });
          }

          const project = await entityManager.findOne(PortfolioProject, {
            where: { id: projectIdNum },
            relations: ["user"],
          });

          if (!project) {
            return reply.status(404).send({
              errors: [
                {
                  title: "Not Found",
                  detail: "Portfolio project not found.",
                },
              ],
            });
          }

          if (project.user.id !== userId) {
            return reply.status(403).send({
              errors: [
                {
                  title: "Forbidden",
                  detail: "You are not authorized to delete this portfolio project.",
                },
              ],
            });
          }

          // Delete the project
          await entityManager.remove(PortfolioProject, project);

          // Update profile completion percentage after portfolio deletion
          await updateProfileCompletionPercentage({ entityManager, userId });

          return reply.status(200).send({
            message: "Portfolio project deleted successfully",
          });
        } catch (err) {
          console.error("Error deleting portfolio project:", err);
          return reply.status(500).send({
            errors: [
              {
                title: "Internal Server Error",
                detail: "An error occurred while deleting the portfolio project.",
              },
            ],
          });
        }
      },
    });
  };
}

function deletePortfolioProjectSchema() {
  return {
    description: 'Delete a portfolio project.',
    summary: 'Delete Portfolio Project',
    tags: ['portfolio'],
    params: jsonApi.object({
      properties: {
        projectId: { type: 'string', description: 'ID of the portfolio project to delete' },
      },
      required: ['projectId'],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: 'string' },
        },
        required: ['message'],
      } as const),
      400: jsonApi.errorResponse('Invalid project ID format.'),
      403: jsonApi.errorResponse('You are not authorized to delete this portfolio project.'),
      404: jsonApi.errorResponse('Portfolio project not found.'),
      500: jsonApi.errorResponse('An error occurred while deleting the portfolio project.'),
    },
  };
}