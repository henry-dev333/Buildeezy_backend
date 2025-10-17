import { EntityManager } from 'typeorm'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { AppFastifyInstance } from '../../../openapi'
import { listUserCategories } from '../../../domain/userCategories/listUserCategories'
import { parseFilterQuery } from '../../../utility/commonFunction'

export { registerGetUserCategoriesController }

function registerGetUserCategoriesController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/users/user-wise-categories',
      schema: getGetUserCategoriesSchema(),
      handler: async (req, reply) => {
        const types = parseFilterQuery(req.query.type)
        const userCategories = await listUserCategories({
          entityManager,
        })(types)

        return reply.status(200).send({
          data: userCategories.map(({ name, slug }) => {
            return { label: name, id: slug }
          }),
        })
      },
    })
  }
}

function getGetUserCategoriesSchema() {
  return {
    description: 'get user categories',
    summary: 'get user categories',
    tags: ['users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    querystring: jsonApi.object({
      properties: {
        type: jsonApi.includeQuery([
          'contractor',
          'specialist',
          'vendor',
          'client',
        ]),
      },
      required: ['type'],
    } as const),

    response: {
      200: jsonApi.object({
        description: 'User categories successfully fetched',
        properties: {
          data: {
            type: 'object',
            items: {
              type: 'object',
              properties: {
                id: {
                  type: 'string',
                },
                label: {
                  type: 'string',
                },
              },
              required: ['name', 'value'],
            },
          },
        },
        required: ['data'],
      } as const),
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}
