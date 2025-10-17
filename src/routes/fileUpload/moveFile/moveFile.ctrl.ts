import { moveAndDeleteFiles } from '../../../domain/upload/fileUpload'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

export { registerMoveFileController }

function registerMoveFileController(app: AppFastifyInstance) {
  return () => {
    app.typedRoute({
      method: 'PUT',
      url: '/upload/:oldFolder/:newFolder',
      schema: deleteUploadedFilesSchema(),
      handler: async (req, reply) => {
        const { oldFolder, newFolder } = req.params
        try {
          await moveAndDeleteFiles({ newFolder, oldFolder })
          reply.status(200).send()
        } catch (err) {
          throw err
        }
      },
    })
  }
}

function deleteUploadedFilesSchema() {
  return {
    summary: 'delete files in folder',
    description: 'delete files in folder',
    tags: ['upload'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        oldFolder: { type: 'string' },
        newFolder: { type: 'string' },
      },
      required: ['oldFolder', 'newFolder'],
    } as const),

    response: {
      200: jsonApi.emptyResponse('file deleted successfully.'),
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}
