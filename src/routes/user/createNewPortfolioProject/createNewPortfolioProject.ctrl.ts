import { EntityManager } from 'typeorm';
import { AppFastifyInstance } from '../../../openapi';
import { jsonApi } from '../../../utility/fastify-json-api-schema';
import { createNewProject } from '../../../domain/user/createNewPortfolioProject';
import { PortfolioProject } from '../../../database/entity/PortfolioProject';
import { updateProfileCompletionPercentage } from '../../../domain/user/updateProfileCompletion';

export { registerCreatePortfolioProjectController };

function registerCreatePortfolioProjectController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "POST",
      url: "/user/portfolio",
      schema: createPortfolioProjectSchema(),
      handler: async (req, reply) => {
        const userId = req.authorizedUserId;
        const { data } = req.body as any;
        if (data.thumbnail) {
          data.thumbnail = {
            url: data.thumbnail,
          };
        }

        try {
          const savedProject = await createNewProject(
            entityManager,
            data,
            userId
          );

          const formattedProject = await entityManager.findOne(
            PortfolioProject,
            {
              where: { id: savedProject.id },
              relations: ["jobLink", "files"],
            }
          );

          const responseProject = {
            ...formattedProject,
            thumbnail: formattedProject.thumbnail?.url ?? null,
          };

          // Update profile completion percentage after portfolio creation
          await updateProfileCompletionPercentage({ entityManager, userId });

          return reply.status(201).send({
            data: responseProject,
          });
        } catch (err) {
          console.error("Error creating portfolio project:", err);
          return reply.status(500).send({
            errors: [
              {
                title: "Internal Server Error",
                detail:
                  "An error occurred while creating the portfolio project.",
              },
            ],
          });
        }
      },
    });
  };
}

function createPortfolioProjectSchema() {
    return {
        description: 'Create a new portfolio project.',
        summary: 'Create Portfolio Project',
        tags: ['portfolio'],
        body: jsonApi.object({
            properties: {
                data: {
                    type: 'object',
                    properties: {
                        title: { type: 'string', description: 'Title of the portfolio project' },
                        role: { type: 'string', description: 'Role played in the project' },
                        project_description: { type: 'string', description: 'Description of the project' },
                        skills: {
                            type: 'array',
                            items: { type: 'string' },
                            description: 'List of skills associated with the project',
                        },
                        jobLinkId: {
                            type: 'number',
                            description: 'ID of the associated job (optional)',
                        },
                        thumbnail :{ type : 'string' , description: 'Thumbnail URL of the portfolio project'},
                        // thumbnail: {
                        //     type: 'object',
                        //     description: 'Thumbnail metadata for the portfolio project',
                        //     nullable: true,
                        //     properties: {
                        //         url: { type: 'string', description: 'Thumbnail URL' },
                        //         type: { type: 'string', description: 'Thumbnail type' },
                        //         size: { type: 'number', description: 'Thumbnail file size' },
                        //         dimensions: {
                        //             type: 'object',
                        //             properties: {
                        //                 width: { type: 'number', description: 'Thumbnail width' },
                        //                 height: { type: 'number', description: 'Thumbnail height' },
                        //             },
                        //         },
                        //     },
                        // },
                        category: { type: 'string', description: 'Portfolio project category (optional)' },
                        status: { type: 'string', description: 'Portfolio project status' },
                        files: {
                            type: 'array',
                            description: 'Files attached to the portfolio project (optional)',
                            items: {
                                type: 'object',
                                required: ['name', 'url', 'type', 'size'],
                                properties: {
                                    name: { type: 'string', description: 'File name' },
                                    url: { type: 'string', description: 'File URL' },
                                    type: { type: 'string', description: 'File type' },
                                    size: { type: 'number', description: 'File size in bytes' },
                                },
                            },
                        },
                    },
                    required: ['title', 'role', 'project_description', 'skills', 'status'],
                },
            },
            required: ['data'],
        }),
        response: {
            201: {
                description: 'Portfolio project created successfully.',
                ...jsonApi.object({
                    properties: {
                        data: {
                            type: 'object',
                        },
                    },
                    required: ['data'],
                } as const),
            },
            400: jsonApi.errorResponse('Invalid request payload.'),
            404: jsonApi.errorResponse('User or Job not found.'),
            500: jsonApi.errorResponse('An error occurred while creating the portfolio project.'),
        },
    };
}
