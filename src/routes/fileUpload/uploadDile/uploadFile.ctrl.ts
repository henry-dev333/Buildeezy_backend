import { File } from 'fastify-formidable'
import * as formidable from 'formidable'
import path from 'path'
import sharp from 'sharp'
import { EntityManager } from 'typeorm'
import { config } from '../../../domain/token/key'
import { createFileUpload, generateFileName, uploadToS3 } from '../../../domain/upload/fileUpload'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { isImageExplicit } from '../../../videoAnalysis/image-labels'
import { analyzeVideoLabels } from '../../../videoAnalysis/video-labels'
const MAX_UPLOAD_SIZE_BYTES = 250 * 1024 * 1024;

export { registerUploadFileController }

function registerUploadFileController(app: AppFastifyInstance, entityManager: EntityManager) {
  return () => {
    app.typedRoute({
      method: 'POST',
      url: '/upload',
      schema: uploadFilesSchema(),
      handler: async (req, reply) => {
        try {
          const form = new formidable.IncomingForm();
          const userId = req.authorizedUserId;
      
          const { files, fields }: { files: formidable.Files; fields: formidable.Fields } =
            await new Promise((resolve, reject) => {
              form.parse(req.raw, (err, fields, files) => {
                if (err) {
                  reject(err);
                } else {
                  resolve({ files, fields });
                }
              });
            });
      
          const { folderName, shouldVerify } = fields;
          if (!folderName) {
            return reply
              .status(400)
              .send(apiError('folderName is required field', '/folderName'));
          }
      
          const uploadedFiles = files.file as File | undefined;
          let resultData: {
            s3Url: string;
            key: string;
            url: string;
            fileName: string;
            type: string;
            fileSize: number;
            dimensions?: { width: number; height: number }; // Add dimensions
            documentId: number;
          }[] = [];
          let errorFiles: string[] = [];
      
          if (uploadedFiles) {
            if (uploadedFiles.size > MAX_UPLOAD_SIZE_BYTES) {
              errorFiles.push(uploadedFiles.originalFilename || 'test');
            }
            if (errorFiles.length) {
              return reply
                .status(400)
                .send(
                  apiError(
                    'One or more files exceed the maximum size limit of 250MB',
                    '/file'
                  )
                );
            }
      
            const ext = uploadedFiles.originalFilename
              ? path.extname(uploadedFiles.originalFilename)
              : '.png';
      
            const prefix = uploadedFiles.mimetype?.split('/')[0] || 'image';
      
            const fileName = generateFileName({
              prefix,
              ext,
              includeMilliseconds: false,
            });

            if (
              uploadedFiles.mimetype &&
              uploadedFiles.mimetype.startsWith("video/") &&
              shouldVerify === "true"
            ) {
              const {explicitContentPresent} = await analyzeVideoLabels(uploadedFiles.filepath);
              if(explicitContentPresent) {
                return reply
                .status(422)
                .send(
                  apiError(
                    'Video contains explicit content. Please upload appropriate material.',
                    '/file'
                  )
                );
              }
            }

            if (
              uploadedFiles.mimetype &&
              uploadedFiles.mimetype.startsWith("image/") &&
              shouldVerify === "true"
            ) {
              const { explicit } = await isImageExplicit(
                uploadedFiles.filepath
              );
              if (explicit) {
                return reply
                  .status(422)
                  .send(
                    apiError(
                      "Image contains explicit content. Please upload appropriate material.",
                      "/file"
                    )
                  );
              }
            }
      
            const result: AWS.S3.ManagedUpload.SendData = await uploadToS3({
              filePath: uploadedFiles.filepath,
              key: `${folderName}/${fileName}`,
              contentType: [
                'video/mp4',
                'video/quicktime',
                'application/octet-stream',
              ].includes(uploadedFiles.mimetype)
                ? 'video/mp4'
                : uploadedFiles.mimetype
                ? uploadedFiles.mimetype
                : 'image/png',
            });
      
            // Determine dimensions if the file is an image
            let dimensions: { width: number; height: number } | null = null;
            if (uploadedFiles.mimetype && uploadedFiles.mimetype.startsWith('image/')) {
              const imageMetadata = await sharp(uploadedFiles.filepath).metadata();
              dimensions = {
                width: imageMetadata.width || 0,
                height: imageMetadata.height || 0,
              };
            }

            const documentInfo = await createFileUpload(entityManager, {
              key: `${folderName}/${fileName}`,
              url: `${config.userUploadUrl}/${folderName}/${fileName}`,
              fileType: uploadedFiles.mimetype || 'unknown',
              fileSize: uploadedFiles.size,
              authorId: userId,
              fileName: fileName
            })
      
            resultData.push({
              key: `${folderName}/${fileName}`,
              url: `${config.userUploadUrl}/${folderName}/${fileName}`,
              fileName,
              s3Url: result.Location,
              type: uploadedFiles.mimetype || 'unknown',
              fileSize: uploadedFiles.size, // Include file size
              dimensions: dimensions || undefined, // Include image dimensions
              documentId: documentInfo.id
            });

            resultData.push()
          }
      
          if (!resultData.length) {
            return reply
              .status(400)
              .send(apiError('Error uploading files', '/upload'));
          }

          
      
          reply.status(200).send({
            data: resultData,
          });
        } catch (err) {
          console.log('🚀 ~ handler: ~ err:', err);
          throw err;
        }
      },
    })
  }
}

function uploadFilesSchema() {
  return {
    summary: 'upload files',
    description: 'upload files',
    tags: ['upload'],
    consumes: ['multipart/form-data'],
    produces: ['application/json'],

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                key: { type: 'string' },
                url: { type: 'string' },
              },
              required: ['key', 'url'],
            },
          },
        },
        required: ['data'],
      } as const),
      400: jsonApi.validationErrorResponse(),
      422: jsonApi.validationErrorResponse(),
    } as const,
  }
}

function apiError(detail: string, pointer: string) {
  return {
    errors: [
      {
        title: 'Error',
        detail,
        source: { pointer },
      },
    ],
  }
}
