import { deleteFile } from '../../../domain/upload/fileUpload'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
export { registerDeleteFileController }

function registerDeleteFileController(app: AppFastifyInstance) {
  return () => {
    app.typedRoute({
      method: 'DELETE',
      url: '/upload/:folderName/:fileName',
      schema: deleteUploadedFilesSchema(),
      handler: async (req, reply) => {
        const { folderName, fileName } = req.params
        try {
          await deleteFile({ key: `${folderName}/${fileName}` })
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
        folderName: { type: 'string' },
        fileName: { type: 'string' },
      },
      required: ['folderName', 'fileName'],
    } as const),

    response: {
      200: jsonApi.emptyResponse('file deleted successfully.'),
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}
