import { EntityManager } from "typeorm";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { PortfolioProject } from "../../../database/entity/PortfolioProject";
import { updatePortfolioProject } from "../../../domain/user/updatePortfolioProject";
import { updateProfileCompletionPercentage } from "../../../domain/user/updateProfileCompletion";

export { registerUpdatePortfolioProjectController };

function registerUpdatePortfolioProjectController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "PATCH",
      url: "/user/portfolio/:projectId",
      schema: updatePortfolioProjectSchema(),
      handler: async (req, reply) => {
        const { projectId } = req.params;
        const { data } = req.body as any;
        const userId = req.authorizedUserId;

        try {
          if (data.thumbnail) {
            if (typeof data.thumbnail === 'string') {
              data.thumbnail = { url: data.thumbnail };
            }
          }
          // Call the domain function to update the portfolio project
          const updatedProject = await updatePortfolioProject(
            entityManager,
            parseInt(projectId, 10),
            data,
            userId
          );

          // Fetch the updated project with relations for response formatting
          const formattedProject = await entityManager.findOne(PortfolioProject, {
            where: { id: updatedProject.id },
            relations: ["jobLink", "files"],
          });

          const responseProject = {
            ...formattedProject,
            thumbnail: formattedProject.thumbnail?.url ?? null,
          };

          // Update profile completion percentage after portfolio update
          await updateProfileCompletionPercentage({ entityManager, userId });

          return reply.status(200).send({
            data: responseProject,
          });
        } catch (err) {
          console.error("Error updating portfolio project:", err);
          return reply.status(err.message.includes("not found") ? 404 : 400).send({
            errors: [
              {
                title: err.message.includes("not found") ? "Not Found" : "Bad Request",
                detail: err.message,
              },
            ],
          });
        }
      },
    });
  };
}

function updatePortfolioProjectSchema() {
  return {
    description: "Update an existing portfolio project.",
    summary: "Update Portfolio Project",
    tags: ["portfolio"],
    params: jsonApi.object({
      properties: {
        projectId: { type: "string", description: "The ID of the portfolio project to update" },
      },
      required: ["projectId"],
    }),
    body: jsonApi.object({
      properties: {
        data: {
          type: "object",
          properties: {
            title: { type: "string", description: "Updated title of the portfolio project" },
            role: { type: "string", description: "Updated role played in the project" },
            project_description: { type: "string", description: "Updated description of the project" },
            skills: {
              type: "array",
              items: { type: "string" },
              description: "List of updated skills associated with the project",
            },
            jobLinkId: {
              type: "number",
              description: "ID of the updated associated job (optional)",
            },
            thumbnail: { type: "string", description: "Updated thumbnail of the portfolio project" },
            // thumbnail: {
            //   type: "object",
            //   description: "Updated thumbnail metadata for the portfolio project",
            //   nullable: true,
            //   properties: {
            //     url: { type: "string", description: "Thumbnail URL" },
            //     type: { type: "string", description: "Thumbnail MIME type" },
            //     size: { type: "number", description: "Thumbnail file size" },
            //     dimensions: {
            //       type: "object",
            //       properties: {
            //         width: { type: "number", description: "Thumbnail width" },
            //         height: { type: "number", description: "Thumbnail height" },
            //       },
            //     },
            //   },
            // },
            category: { type: "string", description: "Updated portfolio project category (optional)" },
            status: { type: "string", description: "Updated status of the portfolio project" },
            files: {
              type: "array",
              description: "List of updated files attached to the portfolio project (optional)",
              items: {
                type: "object",
                required: ["name", "url", "type", "size"],
                properties: {
                  name: { type: "string", description: "Updated file name" },
                  url: { type: "string", description: "Updated file URL" },
                  type: { type: "string", description: "File type" },
                  size: { type: "number", description: "File size in bytes" },
                },
              },
            },
          },
        },
      },
    }),
    response: {
      200: {
        description: "Portfolio project updated successfully.",
        ...jsonApi.object({
          properties: {
            data: { type: "object" },
          },
        } as const),
      },
      400: jsonApi.errorResponse("Invalid request payload."),
      404: jsonApi.errorResponse("Portfolio project not found."),
      500: jsonApi.errorResponse("An error occurred while updating the portfolio project."),
    },
  };
}
