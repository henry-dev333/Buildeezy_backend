import { object } from '../fastify-json-api-utils'

export { errorResponse }

function errorResponse<Description extends string>(description: Description) {
  const errorItemSchema = object({
    properties: {
      title: { type: 'string' },
      detail: { type: 'string', enum: [description] },
      meta: { type: 'object' },
    },
    required: ['title'],
  } as const)

  return object({
    description,
    properties: {
      errors: {
        type: 'array',
        items: errorItemSchema,
      },
    },
    required: ['errors'],
  } as const)
}
